package ru.kroblus.my_mall.service.commerce;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import ru.kroblus.my_mall.dto.response.AppliedCouponDTO;
import ru.kroblus.my_mall.dto.response.CheckoutQuoteDTO;
import ru.kroblus.my_mall.entity.AppUser;
import ru.kroblus.my_mall.entity.Cart;
import ru.kroblus.my_mall.entity.CartItem;
import ru.kroblus.my_mall.entity.Coupon;
import ru.kroblus.my_mall.entity.Merchant;
import ru.kroblus.my_mall.entity.PaymentAttempt;
import ru.kroblus.my_mall.entity.PaymentAttemptCoupon;
import ru.kroblus.my_mall.entity.Product;
import ru.kroblus.my_mall.repository.CartItemRepository;
import ru.kroblus.my_mall.repository.CartRepository;
import ru.kroblus.my_mall.repository.CouponRepository;
import ru.kroblus.my_mall.repository.CouponRedemptionRepository;
import ru.kroblus.my_mall.repository.MerchantRepository;
import ru.kroblus.my_mall.repository.PaymentAttemptCouponRepository;
import ru.kroblus.my_mall.repository.UserRepository;

@ExtendWith(MockitoExtension.class)
class CouponServiceTest {

    @Mock private CouponRepository couponRepository;
    @Mock private CouponRedemptionRepository couponRedemptionRepository;
    @Mock private UserRepository userRepository;
    @Mock private MerchantRepository merchantRepository;
    @Mock private CartRepository cartRepository;
    @Mock private CartItemRepository cartItemRepository;
    @Mock private PaymentAttemptCouponRepository paymentAttemptCouponRepository;

    @InjectMocks private CouponService couponService;

    @Test
    void quoteChoosesBestMerchantCouponsBeforeOnePlatformCoupon() {
        final AppUser buyer = new AppUser();
        final Cart cart = new Cart();
        cart.setUser(buyer);
        final Merchant firstMerchant = merchant(1);
        final Merchant secondMerchant = merchant(2);

        when(userRepository.findByEmail("buyer@example.com")).thenReturn(buyer);
        when(cartRepository.findFirstByUser(buyer)).thenReturn(cart);
        when(cartItemRepository.findAllByCart(cart)).thenReturn(List.of(
                cartItem(cart, product(firstMerchant, "50.00"), 2),
                cartItem(cart, product(secondMerchant, "60.00"), 1)
        ));
        when(merchantRepository.findById(1)).thenReturn(Optional.of(firstMerchant));
        when(merchantRepository.findById(2)).thenReturn(Optional.of(secondMerchant));
        when(couponRepository.findAllByMerchantOrderByCouponIdDesc(firstMerchant)).thenReturn(List.of(
                coupon(1, "First merchant 10%", CouponService.SCOPE_MERCHANT,
                        CouponService.TYPE_PERCENTAGE, "0.10", firstMerchant),
                coupon(2, "First merchant 20 off", CouponService.SCOPE_MERCHANT,
                        CouponService.TYPE_FIXED, "20.00", firstMerchant)
        ));
        when(couponRepository.findAllByMerchantOrderByCouponIdDesc(secondMerchant)).thenReturn(List.of(
                coupon(3, "Second merchant half off", CouponService.SCOPE_MERCHANT,
                        CouponService.TYPE_PERCENTAGE, "0.50", secondMerchant)
        ));
        when(couponRepository.findAllByScopeOrderByCouponIdDesc(CouponService.SCOPE_PLATFORM))
                .thenReturn(List.of(
                        coupon(4, "Platform 15 off", CouponService.SCOPE_PLATFORM,
                                CouponService.TYPE_FIXED, "15.00", null)
                ));

        final CheckoutQuoteDTO quote = couponService.quote("buyer@example.com");

        assertThat(quote.getSubtotal()).isEqualByComparingTo("160.00");
        assertThat(quote.getMerchantDiscount()).isEqualByComparingTo("50.00");
        assertThat(quote.getPlatformDiscount()).isEqualByComparingTo("15.00");
        assertThat(quote.getTotal()).isEqualByComparingTo("95.00");
        assertThat(quote.getAppliedCoupons()).hasSize(3);
    }

    @Test
    void platformMinimumSpendUsesSubtotalBeforeMerchantDiscounts() {
        final AppUser buyer = new AppUser();
        final Cart cart = new Cart();
        cart.setUser(buyer);
        final Merchant merchant = merchant(1);
        final Coupon merchantCoupon = coupon(1, "Merchant 60 off", CouponService.SCOPE_MERCHANT,
                CouponService.TYPE_FIXED, "60.00", merchant);
        final Coupon platformCoupon = coupon(2, "Platform 10 off over 100", CouponService.SCOPE_PLATFORM,
                CouponService.TYPE_FIXED, "10.00", null);
        platformCoupon.setMinimumSpend(new BigDecimal("100.00"));

        when(userRepository.findByEmail("buyer@example.com")).thenReturn(buyer);
        when(cartRepository.findFirstByUser(buyer)).thenReturn(cart);
        when(cartItemRepository.findAllByCart(cart)).thenReturn(List.of(
                cartItem(cart, product(merchant, "100.00"), 1)
        ));
        when(merchantRepository.findById(1)).thenReturn(Optional.of(merchant));
        when(couponRepository.findAllByMerchantOrderByCouponIdDesc(merchant)).thenReturn(List.of(merchantCoupon));
        when(couponRepository.findAllByScopeOrderByCouponIdDesc(CouponService.SCOPE_PLATFORM))
                .thenReturn(List.of(platformCoupon));

        final CheckoutQuoteDTO quote = couponService.quote("buyer@example.com");

        assertThat(quote.getSubtotal()).isEqualByComparingTo("100.00");
        assertThat(quote.getMerchantDiscount()).isEqualByComparingTo("60.00");
        assertThat(quote.getPlatformDiscount()).isEqualByComparingTo("10.00");
        assertThat(quote.getTotal()).isEqualByComparingTo("30.00");
        assertThat(quote.getAppliedCoupons()).hasSize(2);
    }

    @Test
    void paymentCouponReservationReturnsUsageAfterTimeout() {
        final AppUser buyer = new AppUser();
        final Coupon coupon = coupon(
                1, "Platform 10 off", CouponService.SCOPE_PLATFORM, CouponService.TYPE_FIXED, "10.00", null);
        final PaymentAttempt paymentAttempt = new PaymentAttempt();
        paymentAttempt.setExpiresAt(OffsetDateTime.now().minusMinutes(1));
        final CheckoutQuoteDTO quote = new CheckoutQuoteDTO(
                new BigDecimal("100.00"),
                BigDecimal.ZERO,
                new BigDecimal("10.00"),
                new BigDecimal("90.00"),
                List.of(new AppliedCouponDTO(
                        coupon.getCouponId(), coupon.getName(), coupon.getScope(), null, new BigDecimal("10.00")))
        );
        when(couponRepository.findByIdForUpdate(1)).thenReturn(Optional.of(coupon));

        couponService.reserve(buyer, paymentAttempt, quote);

        final ArgumentCaptor<PaymentAttemptCoupon> reservationCaptor =
                ArgumentCaptor.forClass(PaymentAttemptCoupon.class);
        verify(paymentAttemptCouponRepository).save(reservationCaptor.capture());
        final PaymentAttemptCoupon reservation = reservationCaptor.getValue();
        assertThat(coupon.getUsedCount()).isEqualTo(1);
        assertThat(reservation.getStatus()).isEqualTo(CouponService.RESERVATION_RESERVED);

        when(paymentAttemptCouponRepository.findAllByPaymentAttemptAndStatusForUpdate(
                paymentAttempt, CouponService.RESERVATION_RESERVED))
                .thenReturn(List.of(reservation));

        assertThat(couponService.releaseReserved(paymentAttempt)).isEqualTo(1);
        assertThat(coupon.getUsedCount()).isZero();
        assertThat(reservation.getStatus()).isEqualTo(CouponService.RESERVATION_RELEASED);
    }

    private Merchant merchant(final Integer id) {
        final Merchant merchant = new Merchant();
        merchant.setMerchantId(id);
        return merchant;
    }

    private Product product(final Merchant merchant, final String price) {
        final Product product = new Product();
        product.setMerchant(merchant);
        product.setPrice(new BigDecimal(price));
        return product;
    }

    private CartItem cartItem(final Cart cart, final Product product, final Integer quantity) {
        final CartItem cartItem = new CartItem();
        cartItem.setCart(cart);
        cartItem.setProduct(product);
        cartItem.setQuantity(quantity);
        return cartItem;
    }

    private Coupon coupon(final Integer id, final String name, final String scope,
            final String type, final String value, final Merchant merchant) {
        final Coupon coupon = new Coupon();
        coupon.setCouponId(id);
        coupon.setName(name);
        coupon.setScope(scope);
        coupon.setDiscountType(type);
        coupon.setDiscountValue(new BigDecimal(value));
        coupon.setMinimumSpend(BigDecimal.ZERO);
        coupon.setUsedCount(0);
        coupon.setEnabled(true);
        coupon.setMerchant(merchant);
        return coupon;
    }
}
