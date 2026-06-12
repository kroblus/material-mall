package ru.kroblus.my_mall.service.commerce;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import ru.kroblus.my_mall.dto.CouponDTO;
import ru.kroblus.my_mall.dto.response.AppliedCouponDTO;
import ru.kroblus.my_mall.dto.response.CheckoutQuoteDTO;
import ru.kroblus.my_mall.entity.AppUser;
import ru.kroblus.my_mall.entity.Cart;
import ru.kroblus.my_mall.entity.CartItem;
import ru.kroblus.my_mall.entity.Coupon;
import ru.kroblus.my_mall.entity.CouponRedemption;
import ru.kroblus.my_mall.entity.Merchant;
import ru.kroblus.my_mall.entity.Order;
import ru.kroblus.my_mall.entity.PaymentAttempt;
import ru.kroblus.my_mall.entity.PaymentAttemptCoupon;
import ru.kroblus.my_mall.exception.NotFoundException;
import ru.kroblus.my_mall.repository.CartItemRepository;
import ru.kroblus.my_mall.repository.CartRepository;
import ru.kroblus.my_mall.repository.CouponRepository;
import ru.kroblus.my_mall.repository.CouponRedemptionRepository;
import ru.kroblus.my_mall.repository.MerchantRepository;
import ru.kroblus.my_mall.repository.PaymentAttemptCouponRepository;
import ru.kroblus.my_mall.repository.UserRepository;

@Service
public class CouponService {

    public static final String SCOPE_PLATFORM = "PLATFORM";
    public static final String SCOPE_MERCHANT = "MERCHANT";
    public static final String TYPE_PERCENTAGE = "PERCENTAGE";
    public static final String TYPE_FIXED = "FIXED";
    public static final String RESERVATION_RESERVED = "RESERVED";
    public static final String RESERVATION_CONSUMED = "CONSUMED";
    public static final String RESERVATION_RELEASED = "RELEASED";

    private final CouponRepository couponRepository;
    private final UserRepository userRepository;
    private final MerchantRepository merchantRepository;
    private final CartRepository cartRepository;
    private final CartItemRepository cartItemRepository;
    private final CouponRedemptionRepository redemptionRepository;
    private final PaymentAttemptCouponRepository paymentAttemptCouponRepository;

    public CouponService(final CouponRepository couponRepository,
            final UserRepository userRepository,
            final MerchantRepository merchantRepository,
            final CartRepository cartRepository,
            final CartItemRepository cartItemRepository,
            final CouponRedemptionRepository redemptionRepository,
            final PaymentAttemptCouponRepository paymentAttemptCouponRepository) {
        this.couponRepository = couponRepository;
        this.userRepository = userRepository;
        this.merchantRepository = merchantRepository;
        this.cartRepository = cartRepository;
        this.cartItemRepository = cartItemRepository;
        this.redemptionRepository = redemptionRepository;
        this.paymentAttemptCouponRepository = paymentAttemptCouponRepository;
    }

    @Transactional(readOnly = true)
    public List<CouponDTO> findMerchantCoupons(final String email) {
        return couponRepository.findAllByMerchantOrderByCouponIdDesc(requireMerchant(email)).stream()
                .map(this::mapToDTO)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<CouponDTO> findPlatformCoupons() {
        return couponRepository.findAllByScopeOrderByCouponIdDesc(SCOPE_PLATFORM).stream()
                .map(this::mapToDTO)
                .toList();
    }

    @Transactional
    public Integer createMerchantCoupon(final String email, final CouponDTO dto) {
        return save(dto, SCOPE_MERCHANT, requireMerchant(email), null);
    }

    @Transactional
    public Integer createPlatformCoupon(final CouponDTO dto) {
        return save(dto, SCOPE_PLATFORM, null, null);
    }

    @Transactional
    public Integer updateMerchantCoupon(final String email, final Integer couponId, final CouponDTO dto) {
        return save(dto, SCOPE_MERCHANT, requireMerchant(email), couponId);
    }

    @Transactional
    public Integer updatePlatformCoupon(final Integer couponId, final CouponDTO dto) {
        return save(dto, SCOPE_PLATFORM, null, couponId);
    }

    @Transactional(readOnly = true)
    public CheckoutQuoteDTO quote(final String email) {
        final AppUser user = requireUser(email);
        final Cart cart = cartRepository.findFirstByUser(user);
        if (cart == null) {
            return emptyQuote();
        }
        return quote(user, cartItemRepository.findAllByCart(cart));
    }

    @Transactional(readOnly = true)
    public CheckoutQuoteDTO quote(final String email, final List<CartItem> cartItems) {
        return quote(requireUser(email), cartItems);
    }

    @Transactional
    public void redeem(final AppUser user, final Order order, final CheckoutQuoteDTO quote) {
        quote.getAppliedCoupons().stream()
                .sorted(Comparator.comparing(AppliedCouponDTO::getCouponId))
                .forEach(appliedCoupon -> {
                    final Coupon coupon = couponRepository.findByIdForUpdate(appliedCoupon.getCouponId())
                            .orElseThrow(NotFoundException::new);
                    if (!eligibleUsage(coupon, user)) {
                        throw new ResponseStatusException(HttpStatus.CONFLICT, "coupon is no longer available");
                    }
                    coupon.setUsedCount((coupon.getUsedCount() == null ? 0 : coupon.getUsedCount()) + 1);
                    couponRepository.save(coupon);
                    final CouponRedemption redemption = new CouponRedemption();
                    redemption.setCoupon(coupon);
                    redemption.setUser(user);
                    redemption.setOrder(order);
                    redemption.setDiscountAmount(appliedCoupon.getDiscount());
                    redemption.setRedeemedAt(OffsetDateTime.now());
                    redemptionRepository.save(redemption);
                });
    }

    @Transactional
    public void reserve(final AppUser user, final PaymentAttempt paymentAttempt, final CheckoutQuoteDTO quote) {
        quote.getAppliedCoupons().stream()
                .sorted(Comparator.comparing(AppliedCouponDTO::getCouponId))
                .forEach(appliedCoupon -> {
                    final Coupon coupon = couponRepository.findByIdForUpdate(appliedCoupon.getCouponId())
                            .orElseThrow(NotFoundException::new);
                    if (!eligibleUsage(coupon, user)) {
                        throw new ResponseStatusException(HttpStatus.CONFLICT, "coupon is no longer available");
                    }
                    coupon.setUsedCount((coupon.getUsedCount() == null ? 0 : coupon.getUsedCount()) + 1);
                    couponRepository.save(coupon);

                    final PaymentAttemptCoupon reservation = new PaymentAttemptCoupon();
                    reservation.setPaymentAttempt(paymentAttempt);
                    reservation.setCoupon(coupon);
                    reservation.setDiscountAmount(appliedCoupon.getDiscount());
                    reservation.setStatus(RESERVATION_RESERVED);
                    reservation.setCreatedAt(OffsetDateTime.now());
                    paymentAttemptCouponRepository.save(reservation);
                });
    }

    @Transactional
    public void consumeReserved(final PaymentAttempt paymentAttempt, final AppUser user, final Order order) {
        paymentAttemptCouponRepository
                .findAllByPaymentAttemptAndStatusForUpdate(paymentAttempt, RESERVATION_RESERVED)
                .forEach(reservation -> {
                    final CouponRedemption redemption = new CouponRedemption();
                    redemption.setCoupon(reservation.getCoupon());
                    redemption.setUser(user);
                    redemption.setOrder(order);
                    redemption.setDiscountAmount(reservation.getDiscountAmount());
                    redemption.setRedeemedAt(OffsetDateTime.now());
                    redemptionRepository.save(redemption);
                    reservation.setStatus(RESERVATION_CONSUMED);
                    paymentAttemptCouponRepository.save(reservation);
                });
    }

    @Transactional
    public int releaseReserved(final PaymentAttempt paymentAttempt) {
        final List<PaymentAttemptCoupon> reservations = paymentAttemptCouponRepository
                .findAllByPaymentAttemptAndStatusForUpdate(paymentAttempt, RESERVATION_RESERVED);
        reservations.forEach(reservation -> {
            final Coupon coupon = couponRepository.findByIdForUpdate(reservation.getCoupon().getCouponId())
                    .orElseThrow(NotFoundException::new);
            coupon.setUsedCount(Math.max(0, (coupon.getUsedCount() == null ? 0 : coupon.getUsedCount()) - 1));
            couponRepository.save(coupon);
            reservation.setStatus(RESERVATION_RELEASED);
            reservation.setReleasedAt(OffsetDateTime.now());
            paymentAttemptCouponRepository.save(reservation);
        });
        return reservations.size();
    }

    private CheckoutQuoteDTO quote(final AppUser user, final List<CartItem> cartItems) {
        final Map<Integer, BigDecimal> merchantSubtotals = new LinkedHashMap<>();
        final BigDecimal subtotal = cartItems.stream()
                .map(item -> item.getProduct().getPrice().multiply(BigDecimal.valueOf(item.getQuantity())))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        cartItems.forEach(item -> {
            final Merchant merchant = item.getProduct().getMerchant();
            if (merchant == null) {
                return;
            }
            final BigDecimal lineTotal = item.getProduct().getPrice()
                    .multiply(BigDecimal.valueOf(item.getQuantity()));
            merchantSubtotals.merge(merchant.getMerchantId(), lineTotal, BigDecimal::add);
        });

        final List<AppliedCouponDTO> appliedCoupons = new ArrayList<>();
        BigDecimal merchantDiscount = BigDecimal.ZERO;
        for (final Map.Entry<Integer, BigDecimal> entry : merchantSubtotals.entrySet()) {
            final Merchant merchant = merchantRepository.findById(entry.getKey()).orElseThrow(NotFoundException::new);
            final Coupon best = bestCoupon(
                    couponRepository.findAllByMerchantOrderByCouponIdDesc(merchant),
                    entry.getValue(),
                    user
            );
            if (best != null) {
                final BigDecimal discount = discount(best, entry.getValue());
                merchantDiscount = merchantDiscount.add(discount);
                appliedCoupons.add(applied(best, discount));
            }
        }

        final BigDecimal afterMerchantCoupons = subtotal.subtract(merchantDiscount).max(BigDecimal.ZERO);
        final Coupon platformCoupon = bestCoupon(
                couponRepository.findAllByScopeOrderByCouponIdDesc(SCOPE_PLATFORM),
                subtotal,
                user
        );
        final BigDecimal platformDiscount = platformCoupon == null
                ? BigDecimal.ZERO
                : discount(platformCoupon, afterMerchantCoupons);
        if (platformCoupon != null) {
            appliedCoupons.add(applied(platformCoupon, platformDiscount));
        }

        return new CheckoutQuoteDTO(
                money(subtotal),
                money(merchantDiscount),
                money(platformDiscount),
                money(afterMerchantCoupons.subtract(platformDiscount).max(BigDecimal.ZERO)),
                appliedCoupons
        );
    }

    private Integer save(final CouponDTO dto, final String scope, final Merchant merchant, final Integer couponId) {
        final Coupon coupon = couponId == null
                ? new Coupon()
                : couponRepository.findById(couponId).orElseThrow(NotFoundException::new);
        if (couponId != null && !scope.equals(coupon.getScope())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "coupon scope cannot be changed");
        }
        if (couponId != null && SCOPE_MERCHANT.equals(scope)
                && (coupon.getMerchant() == null
                || !coupon.getMerchant().getMerchantId().equals(merchant.getMerchantId()))) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "coupon belongs to another merchant");
        }
        validate(dto);
        coupon.setScope(scope);
        coupon.setMerchant(merchant);
        coupon.setName(dto.getName());
        coupon.setDiscountType(dto.getDiscountType().toUpperCase());
        coupon.setDiscountValue(dto.getDiscountValue());
        coupon.setMinimumSpend(dto.getMinimumSpend() == null ? BigDecimal.ZERO : dto.getMinimumSpend());
        coupon.setValidFrom(dto.getValidFrom());
        coupon.setValidUntil(dto.getValidUntil());
        coupon.setTotalUsageLimit(dto.getTotalUsageLimit());
        coupon.setPerUserUsageLimit(dto.getPerUserUsageLimit());
        coupon.setEnabled(dto.getEnabled() == null || dto.getEnabled());
        if (coupon.getUsedCount() == null) {
            coupon.setUsedCount(0);
        }
        if (coupon.getCreatedAt() == null) {
            coupon.setCreatedAt(OffsetDateTime.now());
        }
        return couponRepository.save(coupon).getCouponId();
    }

    private Coupon bestCoupon(final List<Coupon> coupons, final BigDecimal subtotal, final AppUser user) {
        return coupons.stream()
                .filter(coupon -> eligible(coupon, subtotal, user))
                .max(Comparator.comparing(coupon -> discount(coupon, subtotal)))
                .orElse(null);
    }

    private boolean eligible(final Coupon coupon, final BigDecimal subtotal, final AppUser user) {
        return eligibleUsage(coupon, user) && subtotal.compareTo(coupon.getMinimumSpend()) >= 0;
    }

    private boolean eligibleUsage(final Coupon coupon, final AppUser user) {
        final OffsetDateTime now = OffsetDateTime.now();
        return Boolean.TRUE.equals(coupon.getEnabled())
                && (coupon.getValidFrom() == null || !coupon.getValidFrom().isAfter(now))
                && (coupon.getValidUntil() == null || !coupon.getValidUntil().isBefore(now))
                && (coupon.getTotalUsageLimit() == null
                        || (coupon.getUsedCount() == null ? 0 : coupon.getUsedCount()) < coupon.getTotalUsageLimit())
                && (coupon.getPerUserUsageLimit() == null
                        || redemptionRepository.countByCouponAndUser(coupon, user) < coupon.getPerUserUsageLimit());
    }

    private BigDecimal discount(final Coupon coupon, final BigDecimal subtotal) {
        final BigDecimal rawDiscount = TYPE_PERCENTAGE.equals(coupon.getDiscountType())
                ? subtotal.multiply(coupon.getDiscountValue())
                : coupon.getDiscountValue();
        return money(rawDiscount.min(subtotal).max(BigDecimal.ZERO));
    }

    private void validate(final CouponDTO dto) {
        if (dto == null || dto.getName() == null || dto.getName().isBlank()
                || dto.getDiscountType() == null || dto.getDiscountValue() == null
                || dto.getDiscountValue().compareTo(BigDecimal.ZERO) <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "invalid coupon");
        }
        final String type = dto.getDiscountType().toUpperCase();
        if (!TYPE_FIXED.equals(type) && !TYPE_PERCENTAGE.equals(type)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "invalid coupon discount type");
        }
        if (TYPE_PERCENTAGE.equals(type) && dto.getDiscountValue().compareTo(BigDecimal.ONE) > 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "percentage coupon cannot exceed 1");
        }
        if (dto.getMinimumSpend() != null && dto.getMinimumSpend().compareTo(BigDecimal.ZERO) < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "minimum spend cannot be negative");
        }
        if (dto.getTotalUsageLimit() != null && dto.getTotalUsageLimit() <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "total usage limit must be positive");
        }
        if (dto.getPerUserUsageLimit() != null && dto.getPerUserUsageLimit() <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "per-user usage limit must be positive");
        }
        if (dto.getTotalUsageLimit() != null && dto.getPerUserUsageLimit() != null
                && dto.getPerUserUsageLimit() > dto.getTotalUsageLimit()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "per-user usage limit exceeds total limit");
        }
        if ((dto.getValidFrom() == null) != (dto.getValidUntil() == null)
                || (dto.getValidFrom() != null && !dto.getValidFrom().isBefore(dto.getValidUntil()))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "invalid coupon validity period");
        }
    }

    private Merchant requireMerchant(final String email) {
        final Merchant merchant = merchantRepository.findFirstByUser(requireUser(email));
        if (merchant == null) {
            throw new NotFoundException("merchant not found");
        }
        return merchant;
    }

    private AppUser requireUser(final String email) {
        final AppUser user = userRepository.findByEmail(email);
        if (user == null) {
            throw new NotFoundException("user not found");
        }
        return user;
    }

    private AppliedCouponDTO applied(final Coupon coupon, final BigDecimal discount) {
        return new AppliedCouponDTO(
                coupon.getCouponId(),
                coupon.getName(),
                coupon.getScope(),
                coupon.getMerchant() == null ? null : coupon.getMerchant().getMerchantId(),
                discount
        );
    }

    private CouponDTO mapToDTO(final Coupon coupon) {
        final CouponDTO dto = new CouponDTO();
        dto.setCouponId(coupon.getCouponId());
        dto.setScope(coupon.getScope());
        dto.setDiscountType(coupon.getDiscountType());
        dto.setName(coupon.getName());
        dto.setDiscountValue(coupon.getDiscountValue());
        dto.setMinimumSpend(coupon.getMinimumSpend());
        dto.setValidFrom(coupon.getValidFrom());
        dto.setValidUntil(coupon.getValidUntil());
        dto.setTotalUsageLimit(coupon.getTotalUsageLimit());
        dto.setUsedCount(coupon.getUsedCount());
        dto.setPerUserUsageLimit(coupon.getPerUserUsageLimit());
        dto.setEnabled(coupon.getEnabled());
        dto.setMerchantId(coupon.getMerchant() == null ? null : coupon.getMerchant().getMerchantId());
        return dto;
    }

    private CheckoutQuoteDTO emptyQuote() {
        return new CheckoutQuoteDTO(
                BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO, List.of());
    }

    private BigDecimal money(final BigDecimal value) {
        return value.setScale(2, RoundingMode.HALF_UP);
    }
}
