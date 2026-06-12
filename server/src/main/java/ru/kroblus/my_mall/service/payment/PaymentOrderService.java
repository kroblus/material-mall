package ru.kroblus.my_mall.service.payment;

import ru.kroblus.my_mall.service.commerce.CouponService;
import ru.kroblus.my_mall.service.delivery.DeliveryService;
import ru.kroblus.my_mall.service.settlement.MerchantSettlementService;
import ru.kroblus.my_mall.service.notification.NotificationService;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import ru.kroblus.my_mall.entity.CartItem;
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

@Service
public class PaymentOrderService {

    private final PaymentAttemptItemRepository paymentAttemptItemRepository;
    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;
    private final CartItemRepository cartItemRepository;
    private final DeliveryService deliveryService;
    private final CouponService couponService;
    private final NotificationService notificationService;
    private final MerchantSettlementService merchantSettlementService;

    public PaymentOrderService(
            final PaymentAttemptItemRepository paymentAttemptItemRepository,
            final OrderRepository orderRepository,
            final OrderItemRepository orderItemRepository,
            final CartItemRepository cartItemRepository,
            final DeliveryService deliveryService,
            final CouponService couponService,
            final NotificationService notificationService,
            final MerchantSettlementService merchantSettlementService) {
        this.paymentAttemptItemRepository = paymentAttemptItemRepository;
        this.orderRepository = orderRepository;
        this.orderItemRepository = orderItemRepository;
        this.cartItemRepository = cartItemRepository;
        this.deliveryService = deliveryService;
        this.couponService = couponService;
        this.notificationService = notificationService;
        this.merchantSettlementService = merchantSettlementService;
    }

    @Transactional
    public void snapshot(final PaymentAttempt paymentAttempt, final List<CartItem> cartItems) {
        cartItems.forEach(cartItem -> {
            final Product product = cartItem.getProduct();
            final PaymentAttemptItem attemptItem = new PaymentAttemptItem();
            attemptItem.setPaymentAttempt(paymentAttempt);
            attemptItem.setSourceCartItemId(cartItem.getCartItemId());
            attemptItem.setProduct(product);
            attemptItem.setMerchant(product.getMerchant());
            attemptItem.setQuantity(cartItem.getQuantity());
            attemptItem.setUnitPrice(product.getPrice());
            paymentAttemptItemRepository.save(attemptItem);
        });
    }

    @Transactional
    public Order createOrder(final PaymentAttempt paymentAttempt) {
        return createOrder(paymentAttempt, List.of());
    }

    @Transactional
    public Order createOrder(
            final PaymentAttempt paymentAttempt,
            final List<WechatSubOrderTransaction> subOrderTransactions) {
        if (paymentAttempt.getOrder() != null) {
            return paymentAttempt.getOrder();
        }
        final List<PaymentAttemptItem> attemptItems = paymentAttemptItemRepository
                .findAllByPaymentAttemptOrderByPaymentAttemptItemId(paymentAttempt);
        if (attemptItems.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "payment attempt has no item snapshot");
        }

        final Order order = new Order();
        order.setOrderDate(OffsetDateTime.now());
        order.setOrderStatus("Pending");
        order.setTotalAmount(paymentAttempt.getAmount());
        order.setShippingAddress(paymentAttempt.getShippingAddress());
        order.setPaymentMethod("WECHAT_" + paymentAttempt.getChannel());
        order.setPaymentSummary("WECHAT:" + paymentAttempt.getPaymentReference());
        order.setUser(paymentAttempt.getUser());
        final Order savedOrder = orderRepository.save(order);

        final Map<String, List<OrderItem>> itemsByMerchant = new LinkedHashMap<>();
        final Map<String, Merchant> merchantsByGroup = new LinkedHashMap<>();
        attemptItems.forEach(attemptItem -> {
            final OrderItem orderItem = new OrderItem();
            orderItem.setOrder(savedOrder);
            orderItem.setProduct(attemptItem.getProduct());
            orderItem.setCartQuantity(attemptItem.getQuantity());
            orderItem.setPrice(attemptItem.getUnitPrice());
            orderItem.setFulfillmentStatus("Pending");
            final OrderItem savedOrderItem = orderItemRepository.save(orderItem);
            final Merchant merchant = attemptItem.getMerchant();
            final String merchantKey = merchant == null ? "unassigned" : String.valueOf(merchant.getMerchantId());
            itemsByMerchant.computeIfAbsent(merchantKey, ignored -> new ArrayList<>()).add(savedOrderItem);
            merchantsByGroup.putIfAbsent(merchantKey, merchant);
        });
        itemsByMerchant.forEach((merchantKey, orderItems) ->
                deliveryService.createPackageForOrder(savedOrder, merchantsByGroup.get(merchantKey), orderItems));

        couponService.consumeReserved(paymentAttempt, paymentAttempt.getUser(), savedOrder);
        merchantSettlementService.createPendingRecords(
                paymentAttempt,
                savedOrder,
                attemptItems,
                subOrderTransactions
        );
        deleteUnchangedCartItems(attemptItems);
        notifyOrderCreated(savedOrder, merchantsByGroup.values());
        paymentAttempt.setOrder(savedOrder);
        return savedOrder;
    }

    private void deleteUnchangedCartItems(final List<PaymentAttemptItem> attemptItems) {
        attemptItems.stream()
                .filter(attemptItem -> attemptItem.getSourceCartItemId() != null)
                .forEach(attemptItem -> cartItemRepository.findById(attemptItem.getSourceCartItemId())
                        .filter(cartItem -> cartItem.getProduct().getProductId()
                                .equals(attemptItem.getProduct().getProductId()))
                        .filter(cartItem -> cartItem.getQuantity().equals(attemptItem.getQuantity()))
                        .ifPresent(cartItemRepository::delete));
    }

    private void notifyOrderCreated(final Order order, final Iterable<Merchant> merchants) {
        notificationService.create(
                order.getUser(),
                "ORDER_STATUS",
                "Order created",
                "Order #" + order.getOrderId() + " has been paid and created."
        );
        for (final Merchant merchant : merchants) {
            if (merchant != null) {
                notificationService.create(
                        merchant.getUser(),
                        "ORDER_STATUS",
                        "New paid store order",
                        "Order #" + order.getOrderId() + " includes paid products from your shop."
                );
            }
        }
    }
}
