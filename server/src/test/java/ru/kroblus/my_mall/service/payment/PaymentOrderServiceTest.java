package ru.kroblus.my_mall.service.payment;

import ru.kroblus.my_mall.service.commerce.CouponService;
import ru.kroblus.my_mall.service.delivery.DeliveryService;
import ru.kroblus.my_mall.service.settlement.MerchantSettlementService;
import ru.kroblus.my_mall.service.notification.NotificationService;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import ru.kroblus.my_mall.entity.AppUser;
import ru.kroblus.my_mall.entity.Merchant;
import ru.kroblus.my_mall.entity.Order;
import ru.kroblus.my_mall.entity.OrderItem;
import ru.kroblus.my_mall.entity.PaymentAttempt;
import ru.kroblus.my_mall.entity.PaymentAttemptItem;
import ru.kroblus.my_mall.entity.Product;
import ru.kroblus.my_mall.repository.CartItemRepository;
import ru.kroblus.my_mall.repository.OrderItemRepository;
import ru.kroblus.my_mall.repository.OrderRepository;
import ru.kroblus.my_mall.repository.PaymentAttemptItemRepository;

@ExtendWith(MockitoExtension.class)
class PaymentOrderServiceTest {

    @Mock private PaymentAttemptItemRepository paymentAttemptItemRepository;
    @Mock private OrderRepository orderRepository;
    @Mock private OrderItemRepository orderItemRepository;
    @Mock private CartItemRepository cartItemRepository;
    @Mock private DeliveryService deliveryService;
    @Mock private CouponService couponService;
    @Mock private NotificationService notificationService;
    @Mock private MerchantSettlementService merchantSettlementService;

    @InjectMocks private PaymentOrderService paymentOrderService;

    @Test
    void paidAttemptCreatesOrderPackageAndCouponRedemptionsFromSnapshot() {
        final AppUser buyer = new AppUser();
        final Merchant merchant = new Merchant();
        merchant.setMerchantId(3);
        final Product product = new Product();
        product.setProductId(7);
        final PaymentAttempt paymentAttempt = new PaymentAttempt();
        paymentAttempt.setPaymentReference("payment-ref");
        paymentAttempt.setChannel("NATIVE");
        paymentAttempt.setAmount(new BigDecimal("80.00"));
        paymentAttempt.setShippingAddress("Snapshot address");
        paymentAttempt.setUser(buyer);
        final PaymentAttemptItem attemptItem = new PaymentAttemptItem();
        attemptItem.setPaymentAttempt(paymentAttempt);
        attemptItem.setProduct(product);
        attemptItem.setMerchant(merchant);
        attemptItem.setQuantity(2);
        attemptItem.setUnitPrice(new BigDecimal("40.00"));

        when(paymentAttemptItemRepository.findAllByPaymentAttemptOrderByPaymentAttemptItemId(paymentAttempt))
                .thenReturn(List.of(attemptItem));
        when(orderRepository.save(any(Order.class))).thenAnswer(invocation -> {
            final Order order = invocation.getArgument(0);
            order.setOrderId(11);
            return order;
        });
        when(orderItemRepository.save(any(OrderItem.class))).thenAnswer(invocation -> invocation.getArgument(0));

        final Order order = paymentOrderService.createOrder(paymentAttempt);

        assertThat(order.getTotalAmount()).isEqualByComparingTo("80.00");
        assertThat(order.getShippingAddress()).isEqualTo("Snapshot address");
        assertThat(paymentAttempt.getOrder()).isEqualTo(order);
        verify(deliveryService).createPackageForOrder(eq(order), eq(merchant), anyList());
        verify(couponService).consumeReserved(paymentAttempt, buyer, order);
        verify(merchantSettlementService).createPendingRecords(paymentAttempt, order, List.of(attemptItem), List.of());
    }
}
