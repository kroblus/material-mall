package ru.kroblus.my_mall.service.payment;

import ru.kroblus.my_mall.service.commerce.CouponService;
import ru.kroblus.my_mall.service.commerce.InventoryReservationService;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import ru.kroblus.my_mall.dto.response.CheckoutQuoteDTO;
import ru.kroblus.my_mall.entity.AppUser;
import ru.kroblus.my_mall.entity.Cart;
import ru.kroblus.my_mall.entity.CartItem;
import ru.kroblus.my_mall.entity.Merchant;
import ru.kroblus.my_mall.entity.PaymentAttempt;
import ru.kroblus.my_mall.entity.PaymentAttemptItem;
import ru.kroblus.my_mall.entity.Product;
import ru.kroblus.my_mall.exception.NotFoundException;
import ru.kroblus.my_mall.repository.CartItemRepository;
import ru.kroblus.my_mall.repository.CartRepository;
import ru.kroblus.my_mall.repository.PaymentAttemptItemRepository;
import ru.kroblus.my_mall.repository.PaymentAttemptRepository;
import ru.kroblus.my_mall.repository.UserRepository;

@ExtendWith(MockitoExtension.class)
class WechatPaymentServiceTest {

    @Mock private UserRepository userRepository;
    @Mock private CartRepository cartRepository;
    @Mock private CartItemRepository cartItemRepository;
    @Mock private PaymentAttemptRepository paymentAttemptRepository;
    @Mock private PaymentAttemptItemRepository paymentAttemptItemRepository;
    @Mock private CouponService couponService;
    @Mock private InventoryReservationService reservationService;
    @Mock private WechatCombinedPaymentGateway paymentGateway;
    @Mock private PaymentOrderService paymentOrderService;
    @Mock private PaymentAuditService paymentAuditService;

    private WechatPaymentService paymentService;

    @BeforeEach
    void setUp() {
        paymentService = paymentService(true, false);
    }

    private WechatPaymentService paymentService(final boolean enabled, final boolean demoMode) {
        return new WechatPaymentService(
                enabled,
                demoMode,
                userRepository,
                cartRepository,
                cartItemRepository,
                paymentAttemptRepository,
                paymentAttemptItemRepository,
                couponService,
                reservationService,
                paymentGateway,
                paymentOrderService,
                paymentAuditService
        );
    }

    @Test
    void completionConsumesReservedInventoryOnlyOnce() {
        final PaymentAttempt paymentAttempt = pendingAttempt();
        when(paymentAttemptRepository.findByPaymentReferenceForUpdate("payment-ref"))
                .thenReturn(Optional.of(paymentAttempt));
        when(paymentAttemptRepository.save(paymentAttempt)).thenReturn(paymentAttempt);

        assertThat(paymentService.completePaidAttempt("payment-ref", "wechat-transaction").getStatus())
                .isEqualTo(WechatPaymentService.STATUS_PAID);
        assertThat(paymentService.completePaidAttempt("payment-ref", "wechat-transaction").getStatus())
                .isEqualTo(WechatPaymentService.STATUS_PAID);

        verify(reservationService, times(1)).consume(paymentAttempt);
        verify(paymentOrderService, times(1)).createOrder(paymentAttempt, List.of());
        assertThat(paymentAttempt.getPaidAt()).isNotNull();
    }

    @Test
    void repeatedPaidNotificationRejectsDifferentProviderTransaction() {
        final PaymentAttempt paymentAttempt = pendingAttempt();
        paymentAttempt.setStatus(WechatPaymentService.STATUS_PAID);
        paymentAttempt.setProviderTransactionId("first-transaction");
        when(paymentAttemptRepository.findByPaymentReferenceForUpdate("payment-ref"))
                .thenReturn(Optional.of(paymentAttempt));

        assertThatThrownBy(() -> paymentService.completePaidAttempt("payment-ref", "second-transaction"))
                .isInstanceOf(ResponseStatusException.class)
                .hasMessageContaining("payment transaction does not match");
    }

    @Test
    void demoCompletionUsesOrderCreationFlowForOwnPendingAttempt() {
        paymentService = paymentService(false, true);
        final AppUser user = user();
        final PaymentAttempt paymentAttempt = pendingAttempt();
        paymentAttempt.setUser(user);
        final Merchant merchant = new Merchant();
        merchant.setWechatSubMerchantId("sub-merchant");
        final PaymentAttemptItem attemptItem = new PaymentAttemptItem();
        attemptItem.setMerchant(merchant);
        when(userRepository.findByEmail("buyer@example.com")).thenReturn(user);
        when(paymentAttemptRepository.findByPaymentReferenceForUpdate("payment-ref"))
                .thenReturn(Optional.of(paymentAttempt));
        when(paymentAttemptItemRepository.findAllByPaymentAttemptOrderByPaymentAttemptItemId(paymentAttempt))
                .thenReturn(List.of(attemptItem));
        when(paymentAttemptRepository.save(paymentAttempt)).thenReturn(paymentAttempt);

        assertThat(paymentService.completeDemoPayment("buyer@example.com", "payment-ref").getStatus())
                .isEqualTo(WechatPaymentService.STATUS_PAID);

        verify(reservationService).consume(paymentAttempt);
        verify(paymentOrderService).createOrder(
                paymentAttempt,
                List.of(new WechatSubOrderTransaction("sub-merchant", "demo-payment-ref-sub-merchant"))
        );
        verify(paymentAuditService).record(
                "PAYMENT_ATTEMPT_PAID",
                paymentAttempt,
                "Demo payment completed locally"
        );
        assertThat(paymentAttempt.getProviderTransactionId()).isEqualTo("demo-payment-ref");
        assertThat(paymentAttempt.getPaidAt()).isNotNull();
    }

    @Test
    void demoCompletionIsHiddenWhenDemoModeIsDisabled() {
        paymentService = paymentService(false, false);

        assertThatThrownBy(() -> paymentService.completeDemoPayment("buyer@example.com", "payment-ref"))
                .isInstanceOf(ResponseStatusException.class)
                .hasMessageContaining("demo payment completion is disabled");

        verify(paymentAttemptRepository, never()).findByPaymentReferenceForUpdate(any());
    }

    @Test
    void demoCompletionCannotCompleteAnotherUsersPaymentAttempt() {
        paymentService = paymentService(false, true);
        final AppUser user = user();
        final AppUser otherUser = new AppUser();
        otherUser.setUserId(99);
        final PaymentAttempt paymentAttempt = pendingAttempt();
        paymentAttempt.setUser(otherUser);
        when(userRepository.findByEmail("buyer@example.com")).thenReturn(user);
        when(paymentAttemptRepository.findByPaymentReferenceForUpdate("payment-ref"))
                .thenReturn(Optional.of(paymentAttempt));

        assertThatThrownBy(() -> paymentService.completeDemoPayment("buyer@example.com", "payment-ref"))
                .isInstanceOf(NotFoundException.class)
                .hasMessageContaining("payment attempt not found");

        verify(reservationService, never()).consume(any(PaymentAttempt.class));
        verify(paymentOrderService, never()).createOrder(any(PaymentAttempt.class), any());
    }

    @Test
    void providerClosedAttemptReleasesLocalResources() {
        final PaymentAttempt paymentAttempt = pendingAttempt();
        when(paymentAttemptRepository.findByPaymentReferenceForUpdate("payment-ref"))
                .thenReturn(Optional.of(paymentAttempt));
        when(paymentAttemptRepository.save(paymentAttempt)).thenReturn(paymentAttempt);

        assertThat(paymentService.expireClosedAttempt("payment-ref", "Provider order closed").getStatus())
                .isEqualTo(WechatPaymentService.STATUS_EXPIRED);

        verify(reservationService).release(paymentAttempt);
        verify(couponService).releaseReserved(paymentAttempt);
    }

    @Test
    void createReservesOnlyRequestedCartItems() {
        final AppUser user = new AppUser();
        user.setEmail("buyer@example.com");
        user.setEmailVerified(true);
        user.setAddress("Shanghai");
        final Cart cart = new Cart();
        cart.setUser(user);
        final Merchant merchant = new Merchant();
        merchant.setPaymentOnboardingStatus("COMPLETED");
        merchant.setWechatSubMerchantId("sub-merchant");
        final CartItem selectedItem = cartItem(10, cart, merchant);
        final CartItem ignoredItem = cartItem(11, cart, merchant);
        final List<CartItem> selectedItems = List.of(selectedItem);
        final CheckoutQuoteDTO quote = new CheckoutQuoteDTO(
                new BigDecimal("12.50"),
                BigDecimal.ZERO,
                BigDecimal.ZERO,
                new BigDecimal("12.50"),
                List.of()
        );

        when(userRepository.findByEmail("buyer@example.com")).thenReturn(user);
        when(cartRepository.findFirstByUser(user)).thenReturn(cart);
        when(cartItemRepository.findAllByCart(cart)).thenReturn(List.of(selectedItem, ignoredItem));
        when(couponService.quote("buyer@example.com", selectedItems)).thenReturn(quote);
        when(paymentAttemptRepository.save(any(PaymentAttempt.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        when(paymentGateway.createCheckoutUrl(
                any(PaymentAttempt.class),
                eq(selectedItems),
                eq(quote),
                any(WechatPayClientContext.class)))
                .thenReturn("weixin://checkout");

        assertThat(paymentService.create("buyer@example.com", "NATIVE", null, List.of(10), "127.0.0.1").getAmount())
                .isEqualByComparingTo("12.50");

        verify(reservationService).reserve(any(PaymentAttempt.class), eq(selectedItems));
        verify(couponService).quote("buyer@example.com", selectedItems);
        verify(paymentOrderService).snapshot(any(PaymentAttempt.class), eq(selectedItems));
        verify(paymentGateway).createCheckoutUrl(
                any(PaymentAttempt.class),
                eq(selectedItems),
                eq(quote),
                any(WechatPayClientContext.class));
    }

    @Test
    void createRejectsCartItemsFromMerchantWithoutCompletedPaymentOnboarding() {
        final AppUser user = new AppUser();
        user.setEmail("buyer@example.com");
        user.setEmailVerified(true);
        final Cart cart = new Cart();
        cart.setUser(user);
        final Merchant merchant = new Merchant();
        merchant.setPaymentOnboardingStatus("PENDING");
        merchant.setWechatSubMerchantId("sub-merchant");
        final CartItem cartItem = cartItem(10, cart, merchant);

        when(userRepository.findByEmail("buyer@example.com")).thenReturn(user);
        when(cartRepository.findFirstByUser(user)).thenReturn(cart);
        when(cartItemRepository.findAllByCart(cart)).thenReturn(List.of(cartItem));

        assertThatThrownBy(() -> paymentService.create("buyer@example.com", "NATIVE", null, List.of(10), "127.0.0.1"))
                .isInstanceOf(ResponseStatusException.class)
                .hasMessageContaining("a merchant has not completed WeChat Pay onboarding");

        verify(paymentAttemptRepository, never()).save(any(PaymentAttempt.class));
        verify(reservationService, never()).reserve(any(PaymentAttempt.class), any());
        verify(paymentGateway, never()).createCheckoutUrl(
                any(PaymentAttempt.class),
                any(),
                any(CheckoutQuoteDTO.class),
                any(WechatPayClientContext.class));
    }

    @Test
    void buyerCancellationClosesRemotePaymentAndReleasesLocalReservations() {
        final AppUser user = user();
        final PaymentAttempt paymentAttempt = pendingAttempt();
        paymentAttempt.setUser(user);
        final List<PaymentAttemptItem> paymentAttemptItems = List.of(new PaymentAttemptItem());
        when(userRepository.findByEmail("buyer@example.com")).thenReturn(user);
        when(paymentAttemptRepository.findByPaymentReferenceForUpdate("payment-ref"))
                .thenReturn(Optional.of(paymentAttempt));
        when(paymentAttemptItemRepository.findAllByPaymentAttemptOrderByPaymentAttemptItemId(paymentAttempt))
                .thenReturn(paymentAttemptItems);
        when(paymentAttemptRepository.save(paymentAttempt)).thenReturn(paymentAttempt);

        assertThat(paymentService.cancelPendingAttempt("buyer@example.com", "payment-ref").getStatus())
                .isEqualTo(WechatPaymentService.STATUS_CANCELLED);

        final var inOrder = inOrder(paymentGateway, reservationService, couponService, paymentAttemptRepository);
        inOrder.verify(paymentGateway).close(paymentAttempt, paymentAttemptItems);
        inOrder.verify(reservationService).release(paymentAttempt);
        inOrder.verify(couponService).releaseReserved(paymentAttempt);
        inOrder.verify(paymentAttemptRepository).save(paymentAttempt);
        verify(paymentAuditService).record(
                "PAYMENT_ATTEMPT_CANCELLED",
                paymentAttempt,
                "Payment cancelled by buyer"
        );
    }

    @Test
    void buyerCancellationKeepsLocalReservationsWhenRemoteCloseFails() {
        final AppUser user = user();
        final PaymentAttempt paymentAttempt = pendingAttempt();
        paymentAttempt.setUser(user);
        final List<PaymentAttemptItem> paymentAttemptItems = List.of(new PaymentAttemptItem());
        when(userRepository.findByEmail("buyer@example.com")).thenReturn(user);
        when(paymentAttemptRepository.findByPaymentReferenceForUpdate("payment-ref"))
                .thenReturn(Optional.of(paymentAttempt));
        when(paymentAttemptItemRepository.findAllByPaymentAttemptOrderByPaymentAttemptItemId(paymentAttempt))
                .thenReturn(paymentAttemptItems);
        doThrow(new ResponseStatusException(HttpStatus.BAD_GATEWAY, "remote close failed"))
                .when(paymentGateway).close(paymentAttempt, paymentAttemptItems);

        assertThatThrownBy(() -> paymentService.cancelPendingAttempt("buyer@example.com", "payment-ref"))
                .isInstanceOf(ResponseStatusException.class)
                .hasMessageContaining("remote close failed");

        assertThat(paymentAttempt.getStatus()).isEqualTo(WechatPaymentService.STATUS_PENDING);
        verify(reservationService, never()).release(paymentAttempt);
        verify(couponService, never()).releaseReserved(paymentAttempt);
        verify(paymentAttemptRepository, never()).save(paymentAttempt);
    }

    private CartItem cartItem(final int id, final Cart cart, final Merchant merchant) {
        final Product product = new Product();
        product.setMerchant(merchant);
        final CartItem cartItem = new CartItem();
        cartItem.setCartItemId(id);
        cartItem.setCart(cart);
        cartItem.setProduct(product);
        cartItem.setQuantity(1);
        return cartItem;
    }

    private AppUser user() {
        final AppUser user = new AppUser();
        user.setUserId(7);
        user.setEmail("buyer@example.com");
        return user;
    }

    private PaymentAttempt pendingAttempt() {
        final PaymentAttempt paymentAttempt = new PaymentAttempt();
        paymentAttempt.setPaymentAttemptId(1);
        paymentAttempt.setPaymentReference("payment-ref");
        paymentAttempt.setProvider("WECHAT");
        paymentAttempt.setChannel("NATIVE");
        paymentAttempt.setStatus(WechatPaymentService.STATUS_PENDING);
        paymentAttempt.setAmount(new BigDecimal("20.00"));
        paymentAttempt.setCreatedAt(OffsetDateTime.now());
        paymentAttempt.setExpiresAt(OffsetDateTime.now().plusMinutes(15));
        return paymentAttempt;
    }
}
