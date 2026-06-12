package ru.kroblus.my_mall.service.payment;

import ru.kroblus.my_mall.service.commerce.CouponService;
import ru.kroblus.my_mall.service.commerce.InventoryReservationService;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import ru.kroblus.my_mall.dto.response.CheckoutQuoteDTO;
import ru.kroblus.my_mall.dto.response.PaymentAttemptDTO;
import ru.kroblus.my_mall.entity.AppUser;
import ru.kroblus.my_mall.entity.Cart;
import ru.kroblus.my_mall.entity.CartItem;
import ru.kroblus.my_mall.entity.Merchant;
import ru.kroblus.my_mall.entity.PaymentAttempt;
import ru.kroblus.my_mall.entity.PaymentAttemptItem;
import ru.kroblus.my_mall.exception.NotFoundException;
import ru.kroblus.my_mall.repository.CartItemRepository;
import ru.kroblus.my_mall.repository.CartRepository;
import ru.kroblus.my_mall.repository.PaymentAttemptItemRepository;
import ru.kroblus.my_mall.repository.PaymentAttemptRepository;
import ru.kroblus.my_mall.repository.UserRepository;

@Service
public class WechatPaymentService {

    public static final String STATUS_PREPARING = "PREPARING";
    public static final String STATUS_PENDING = "PENDING";
    public static final String STATUS_PAID = "PAID";
    public static final String STATUS_EXPIRED = "EXPIRED";
    public static final String STATUS_CANCELLED = "CANCELLED";

    private final boolean enabled;
    private final boolean demoMode;
    private final UserRepository userRepository;
    private final CartRepository cartRepository;
    private final CartItemRepository cartItemRepository;
    private final PaymentAttemptRepository paymentAttemptRepository;
    private final PaymentAttemptItemRepository paymentAttemptItemRepository;
    private final CouponService couponService;
    private final InventoryReservationService reservationService;
    private final WechatCombinedPaymentGateway paymentGateway;
    private final PaymentOrderService paymentOrderService;
    private final PaymentAuditService paymentAuditService;

    public WechatPaymentService(
            @Value("${app.wechat-pay.enabled:false}") final boolean enabled,
            @Value("${app.wechat-pay.demo-mode:false}") final boolean demoMode,
            final UserRepository userRepository,
            final CartRepository cartRepository,
            final CartItemRepository cartItemRepository,
            final PaymentAttemptRepository paymentAttemptRepository,
            final PaymentAttemptItemRepository paymentAttemptItemRepository,
            final CouponService couponService,
            final InventoryReservationService reservationService,
            final WechatCombinedPaymentGateway paymentGateway,
            final PaymentOrderService paymentOrderService,
            final PaymentAuditService paymentAuditService) {
        this.enabled = enabled;
        this.demoMode = demoMode;
        this.userRepository = userRepository;
        this.cartRepository = cartRepository;
        this.cartItemRepository = cartItemRepository;
        this.paymentAttemptRepository = paymentAttemptRepository;
        this.paymentAttemptItemRepository = paymentAttemptItemRepository;
        this.couponService = couponService;
        this.reservationService = reservationService;
        this.paymentGateway = paymentGateway;
        this.paymentOrderService = paymentOrderService;
        this.paymentAuditService = paymentAuditService;
    }

    @Transactional
    public PaymentAttemptDTO create(
            final String email,
            final String requestedChannel,
            final String requestedShippingAddress,
            final List<Integer> requestedCartItemIds,
            final String payerClientIp) {
        if (!enabled && !demoMode) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "WeChat Pay is not enabled");
        }
        final AppUser user = requireUser(email);
        if (!Boolean.TRUE.equals(user.getEmailVerified())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "email verification is required before payment");
        }
        final Cart cart = cartRepository.findFirstByUser(user);
        final List<CartItem> allCartItems = cart == null ? List.of() : cartItemRepository.findAllByCart(cart);
        final List<CartItem> cartItems = selectCartItems(allCartItems, requestedCartItemIds);
        if (cartItems.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "cart is empty");
        }
        ensureMerchantsCanReceivePayments(cartItems);

        final PaymentAttempt paymentAttempt = new PaymentAttempt();
        paymentAttempt.setPaymentReference(UUID.randomUUID().toString().replace("-", ""));
        paymentAttempt.setProvider("WECHAT");
        paymentAttempt.setChannel(normalizeChannel(requestedChannel));
        paymentAttempt.setStatus(STATUS_PREPARING);
        paymentAttempt.setAmount(BigDecimal.ZERO);
        paymentAttempt.setShippingAddress(normalizeShippingAddress(requestedShippingAddress, user));
        paymentAttempt.setCreatedAt(OffsetDateTime.now());
        paymentAttempt.setExpiresAt(OffsetDateTime.now().plusMinutes(15));
        paymentAttempt.setUser(user);
        paymentAttemptRepository.save(paymentAttempt);

        reservationService.reserve(paymentAttempt, cartItems);
        final CheckoutQuoteDTO quote = couponService.quote(email, cartItems);
        if (quote.getTotal().compareTo(BigDecimal.ZERO) <= 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "WeChat Pay amount must be positive");
        }
        paymentAttempt.setAmount(quote.getTotal());
        couponService.reserve(user, paymentAttempt, quote);
        paymentOrderService.snapshot(paymentAttempt, cartItems);
        paymentAttempt.setCheckoutUrl(paymentGateway.createCheckoutUrl(
                paymentAttempt,
                cartItems,
                quote,
                new WechatPayClientContext(payerClientIp)));
        paymentAttempt.setStatus(STATUS_PENDING);
        final PaymentAttempt savedAttempt = paymentAttemptRepository.save(paymentAttempt);
        paymentAuditService.record("PAYMENT_ATTEMPT_CREATED", savedAttempt, "Checkout URL created");
        return map(savedAttempt);
    }

    @Transactional(readOnly = true)
    public PaymentAttemptDTO get(final String email, final String paymentReference) {
        final PaymentAttempt paymentAttempt = paymentAttemptRepository
                .findFirstByPaymentReferenceAndUser(paymentReference, requireUser(email));
        if (paymentAttempt == null) throw new NotFoundException("payment attempt not found");
        return map(paymentAttempt);
    }

    @Transactional
    public PaymentAttemptDTO completePaidAttempt(
            final String paymentReference,
            final String providerTransactionId) {
        return completePaidAttempt(paymentReference, providerTransactionId, List.of());
    }

    @Transactional
    public PaymentAttemptDTO completePaidAttempt(
            final String paymentReference,
            final String providerTransactionId,
            final List<WechatSubOrderTransaction> subOrderTransactions) {
        if (paymentReference == null || paymentReference.isBlank()
                || providerTransactionId == null || providerTransactionId.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "payment identifiers are required");
        }
        final PaymentAttempt paymentAttempt = paymentAttemptRepository
                .findByPaymentReferenceForUpdate(paymentReference)
                .orElseThrow(() -> new NotFoundException("payment attempt not found"));
        return completeLoadedPaidAttempt(
                paymentAttempt,
                providerTransactionId,
                subOrderTransactions,
                "Verified payment notification completed"
        );
    }

    @Transactional
    public PaymentAttemptDTO completeDemoPayment(
            final String email,
            final String paymentReference) {
        if (!demoMode) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "demo payment completion is disabled");
        }
        if (paymentReference == null || paymentReference.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "payment reference is required");
        }
        final AppUser user = requireUser(email);
        final PaymentAttempt paymentAttempt = paymentAttemptRepository
                .findByPaymentReferenceForUpdate(paymentReference)
                .orElseThrow(() -> new NotFoundException("payment attempt not found"));
        if (!paymentAttemptBelongsTo(paymentAttempt, user)) {
            throw new NotFoundException("payment attempt not found");
        }
        if (STATUS_PAID.equals(paymentAttempt.getStatus())) {
            return map(paymentAttempt);
        }
        final List<WechatSubOrderTransaction> demoSubOrderTransactions =
                demoSubOrderTransactions(paymentAttempt, paymentReference);
        return completeLoadedPaidAttempt(
                paymentAttempt,
                "demo-" + paymentReference,
                demoSubOrderTransactions,
                "Demo payment completed locally"
        );
    }

    private List<WechatSubOrderTransaction> demoSubOrderTransactions(
            final PaymentAttempt paymentAttempt,
            final String paymentReference) {
        final Map<String, WechatSubOrderTransaction> transactionsBySubMerchant = new LinkedHashMap<>();
        final List<PaymentAttemptItem> attemptItems = paymentAttemptItemRepository
                .findAllByPaymentAttemptOrderByPaymentAttemptItemId(paymentAttempt);
        attemptItems.forEach(item -> {
            final Merchant merchant = item.getMerchant();
            if (merchant == null
                    || merchant.getWechatSubMerchantId() == null
                    || merchant.getWechatSubMerchantId().isBlank()) {
                throw new IllegalStateException("WeChat payment item has no merchant transaction target");
            }
            final String subMerchantId = merchant.getWechatSubMerchantId();
            transactionsBySubMerchant.putIfAbsent(
                    subMerchantId,
                    new WechatSubOrderTransaction(
                            subMerchantId,
                            "demo-" + paymentReference + "-" + subMerchantId
                    )
            );
        });
        return List.copyOf(transactionsBySubMerchant.values());
    }

    private PaymentAttemptDTO completeLoadedPaidAttempt(
            final PaymentAttempt paymentAttempt,
            final String providerTransactionId,
            final List<WechatSubOrderTransaction> subOrderTransactions,
            final String auditDetails) {
        if (STATUS_PAID.equals(paymentAttempt.getStatus())) {
            if (!providerTransactionId.equals(paymentAttempt.getProviderTransactionId())) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "payment transaction does not match");
            }
            return map(paymentAttempt);
        }
        if (!STATUS_PENDING.equals(paymentAttempt.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "payment attempt is not awaiting completion"
            );
        }
        final PaymentAttempt existingTransaction = paymentAttemptRepository
                .findFirstByProviderTransactionId(providerTransactionId);
        if (existingTransaction != null
                && !existingTransaction.getPaymentAttemptId().equals(paymentAttempt.getPaymentAttemptId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "payment transaction is already in use");
        }

        reservationService.consume(paymentAttempt);
        paymentOrderService.createOrder(paymentAttempt, subOrderTransactions);
        paymentAttempt.setProviderTransactionId(providerTransactionId);
        paymentAttempt.setStatus(STATUS_PAID);
        paymentAttempt.setPaidAt(OffsetDateTime.now());
        final PaymentAttempt savedAttempt = paymentAttemptRepository.save(paymentAttempt);
        paymentAuditService.record("PAYMENT_ATTEMPT_PAID", savedAttempt, auditDetails);
        return map(savedAttempt);
    }

    @Transactional
    public PaymentAttemptDTO expireClosedAttempt(
            final String paymentReference,
            final String reason) {
        final PaymentAttempt paymentAttempt = paymentAttemptRepository
                .findByPaymentReferenceForUpdate(paymentReference)
                .orElseThrow(() -> new NotFoundException("payment attempt not found"));
        if (STATUS_PAID.equals(paymentAttempt.getStatus())
                || STATUS_EXPIRED.equals(paymentAttempt.getStatus())) {
            return map(paymentAttempt);
        }
        if (!STATUS_PENDING.equals(paymentAttempt.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "payment attempt is not awaiting expiration"
            );
        }
        reservationService.release(paymentAttempt);
        couponService.releaseReserved(paymentAttempt);
        paymentAttempt.setStatus(STATUS_EXPIRED);
        final PaymentAttempt savedAttempt = paymentAttemptRepository.save(paymentAttempt);
        paymentAuditService.record(
                "PAYMENT_ATTEMPT_EXPIRED",
                savedAttempt,
                reason == null || reason.isBlank() ? "Provider order closed" : reason
        );
        return map(savedAttempt);
    }

    @Transactional
    public PaymentAttemptDTO cancelPendingAttempt(
            final String email,
            final String paymentReference) {
        final AppUser user = requireUser(email);
        final PaymentAttempt paymentAttempt = paymentAttemptRepository
                .findByPaymentReferenceForUpdate(paymentReference)
                .orElseThrow(() -> new NotFoundException("payment attempt not found"));
        if (!paymentAttemptBelongsTo(paymentAttempt, user)) {
            throw new NotFoundException("payment attempt not found");
        }
        if (STATUS_CANCELLED.equals(paymentAttempt.getStatus())
                || STATUS_EXPIRED.equals(paymentAttempt.getStatus())) {
            return map(paymentAttempt);
        }
        if (STATUS_PAID.equals(paymentAttempt.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "paid payment attempts cannot be cancelled");
        }
        if (!STATUS_PENDING.equals(paymentAttempt.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "payment attempt is not awaiting cancellation");
        }

        final var paymentAttemptItems = paymentAttemptItemRepository
                .findAllByPaymentAttemptOrderByPaymentAttemptItemId(paymentAttempt);
        paymentGateway.close(paymentAttempt, paymentAttemptItems);
        reservationService.release(paymentAttempt);
        couponService.releaseReserved(paymentAttempt);
        paymentAttempt.setStatus(STATUS_CANCELLED);
        final PaymentAttempt savedAttempt = paymentAttemptRepository.save(paymentAttempt);
        paymentAuditService.record("PAYMENT_ATTEMPT_CANCELLED", savedAttempt, "Payment cancelled by buyer");
        return map(savedAttempt);
    }

    private void ensureMerchantsCanReceivePayments(final List<CartItem> cartItems) {
        cartItems.stream()
                .map(item -> item.getProduct().getMerchant())
                .distinct()
                .forEach(merchant -> {
                    if (merchant == null
                            || !"COMPLETED".equalsIgnoreCase(merchant.getPaymentOnboardingStatus())
                            || merchant.getWechatSubMerchantId() == null
                            || merchant.getWechatSubMerchantId().isBlank()) {
                        throw new ResponseStatusException(
                                HttpStatus.CONFLICT,
                                "a merchant has not completed WeChat Pay onboarding"
                        );
                    }
                });
    }

    private String normalizeChannel(final String requestedChannel) {
        final String channel = requestedChannel == null ? "NATIVE" : requestedChannel.toUpperCase(Locale.ROOT);
        if (!"NATIVE".equals(channel) && !"H5".equals(channel)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "WeChat Pay channel must be NATIVE or H5");
        }
        return channel;
    }

    private String normalizeShippingAddress(final String requestedShippingAddress, final AppUser user) {
        return requestedShippingAddress == null || requestedShippingAddress.isBlank()
                ? user.getAddress()
                : requestedShippingAddress.trim();
    }

    private List<CartItem> selectCartItems(
            final List<CartItem> cartItems,
            final List<Integer> requestedCartItemIds) {
        if (requestedCartItemIds == null || requestedCartItemIds.isEmpty()) {
            return cartItems;
        }
        final Set<Integer> requestedIds = new HashSet<>(requestedCartItemIds);
        final List<CartItem> selectedItems = cartItems.stream()
                .filter(item -> requestedIds.contains(item.getCartItemId()))
                .toList();
        if (selectedItems.size() != requestedIds.size()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "selected cart item is unavailable");
        }
        return selectedItems;
    }

    private AppUser requireUser(final String email) {
        final AppUser user = userRepository.findByEmail(email);
        if (user == null) throw new NotFoundException("user not found");
        return user;
    }

    private boolean paymentAttemptBelongsTo(final PaymentAttempt paymentAttempt, final AppUser user) {
        return paymentAttempt.getUser() != null
                && paymentAttempt.getUser().getUserId() != null
                && paymentAttempt.getUser().getUserId().equals(user.getUserId());
    }

    private PaymentAttemptDTO map(final PaymentAttempt paymentAttempt) {
        return new PaymentAttemptDTO(
                paymentAttempt.getPaymentReference(),
                paymentAttempt.getProvider(),
                paymentAttempt.getChannel(),
                paymentAttempt.getStatus(),
                paymentAttempt.getAmount(),
                paymentAttempt.getCheckoutUrl(),
                paymentAttempt.getExpiresAt(),
                paymentAttempt.getPaidAt()
        );
    }
}
