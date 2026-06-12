package ru.kroblus.my_mall.service.commerce;

import ru.kroblus.my_mall.service.delivery.DeliveryService;
import ru.kroblus.my_mall.service.notification.NotificationService;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import ru.kroblus.my_mall.entity.CartItem;
import ru.kroblus.my_mall.entity.Cart;
import ru.kroblus.my_mall.entity.Merchant;
import ru.kroblus.my_mall.entity.OrderItem;
import ru.kroblus.my_mall.entity.Order;
import ru.kroblus.my_mall.entity.Product;
import ru.kroblus.my_mall.entity.AppUser;
import ru.kroblus.my_mall.dto.OrderDTO;
import ru.kroblus.my_mall.dto.response.DeliveryEventDTO;
import ru.kroblus.my_mall.dto.response.DeliveryPackageDTO;
import ru.kroblus.my_mall.dto.response.OrderItemViewDTO;
import ru.kroblus.my_mall.dto.response.OrderViewDTO;
import ru.kroblus.my_mall.dto.response.CheckoutQuoteDTO;
import ru.kroblus.my_mall.repository.CartItemRepository;
import ru.kroblus.my_mall.repository.AdminRepository;
import ru.kroblus.my_mall.repository.CartRepository;
import ru.kroblus.my_mall.repository.OrderItemRepository;
import ru.kroblus.my_mall.repository.OrderRepository;
import ru.kroblus.my_mall.repository.ProductRepository;
import ru.kroblus.my_mall.repository.UserRepository;
import ru.kroblus.my_mall.repository.MerchantRepository;
import ru.kroblus.my_mall.exception.NotFoundException;
import ru.kroblus.my_mall.exception.ReferencedWarning;
import ru.kroblus.my_mall.dto.request.CheckoutRequest;


@Service
public class OrderService {

    private final OrderRepository ordersRepository;
    private final UserRepository usersRepository;
    private final OrderItemRepository orderDetailRepository;
    private final CartRepository cartsRepository;
    private final CartItemRepository cartItemsRepository;
    private final ProductRepository productsRepository;
    private final DeliveryService deliveryService;
    private final AdminRepository adminRepository;
    private final MerchantRepository merchantRepository;
    private final NotificationService notificationService;
    private final InventoryReservationService inventoryReservationService;
    private final CouponService couponService;

    public OrderService(final OrderRepository ordersRepository,
            final UserRepository usersRepository,
            final OrderItemRepository orderDetailRepository,
            final CartRepository cartsRepository,
            final CartItemRepository cartItemsRepository,
            final ProductRepository productsRepository,
            final DeliveryService deliveryService,
            final AdminRepository adminRepository,
            final MerchantRepository merchantRepository,
            final NotificationService notificationService,
            final InventoryReservationService inventoryReservationService,
            final CouponService couponService) {
        this.ordersRepository = ordersRepository;
        this.usersRepository = usersRepository;
        this.orderDetailRepository = orderDetailRepository;
        this.cartsRepository = cartsRepository;
        this.cartItemsRepository = cartItemsRepository;
        this.productsRepository = productsRepository;
        this.deliveryService = deliveryService;
        this.adminRepository = adminRepository;
        this.merchantRepository = merchantRepository;
        this.notificationService = notificationService;
        this.inventoryReservationService = inventoryReservationService;
        this.couponService = couponService;
    }

    public List<OrderDTO> findAll() {
        final List<Order> orderses = ordersRepository.findAll(Sort.by("orderId"));
        return orderses.stream()
                .map(orders -> mapToDTO(orders, new OrderDTO()))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<OrderViewDTO> findAllViews() {
        return ordersRepository.findAll(Sort.by("orderId").descending()).stream()
                .map(this::mapToView)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<OrderViewDTO> findVisibleViews(final String email) {
        final AppUser user = usersRepository.findByEmail(email);
        if (user == null) {
            return List.of();
        }
        if (adminRepository.findFirstByUser(user) != null) {
            return findAllViews();
        }
        final Merchant merchant = merchantRepository.findFirstByUser(user);
        if (merchant == null) {
            return List.of();
        }
        final Integer merchantId = merchant.getMerchantId();
        return ordersRepository.findAll(Sort.by("orderId").descending()).stream()
                .map(order -> mapToView(order, merchantId))
                .filter(orderView -> !orderView.getItems().isEmpty())
                .toList();
    }

    @Transactional(readOnly = true)
    public List<OrderViewDTO> findViewsByUser(final Integer userId) {
        final AppUser user = usersRepository.findById(userId)
                .orElseThrow(() -> new NotFoundException("user not found"));
        return ordersRepository.findAllByUserOrderByOrderIdDesc(user).stream()
                .map(this::mapToView)
                .toList();
    }

    public OrderDTO get(final Integer orderId) {
        return ordersRepository.findById(orderId)
                .map(orders -> mapToDTO(orders, new OrderDTO()))
                .orElseThrow(NotFoundException::new);
    }

    public Integer create(final OrderDTO ordersDTO) {
        final Order orders = new Order();
        mapToEntity(ordersDTO, orders);
        return ordersRepository.save(orders).getOrderId();
    }

    @Transactional
    public OrderViewDTO checkout(final Integer userId, final CheckoutRequest checkoutRequest) {
        final AppUser user = usersRepository.findById(userId)
                .orElseThrow(() -> new NotFoundException("user not found"));
        if (!Boolean.TRUE.equals(user.getEmailVerified())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "email verification is required before checkout");
        }
        final Cart cart = cartsRepository.findFirstByUser(user);
        if (cart == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "cart is empty");
        }

        final List<CartItem> allCartItems = cartItemsRepository.findAllByCart(cart);
        final List<CartItem> cartItems = checkoutRequest == null
                || checkoutRequest.getCartItemIds() == null
                || checkoutRequest.getCartItemIds().isEmpty()
                ? allCartItems
                : allCartItems.stream()
                        .filter(item -> checkoutRequest.getCartItemIds().contains(item.getCartItemId()))
                        .toList();
        if (cartItems.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "cart is empty");
        }

        final Map<Integer, Product> lockedProducts = new LinkedHashMap<>();
        for (final CartItem item : cartItems) {
            final Product product = productsRepository.findByIdForUpdate(item.getProduct().getProductId())
                    .orElseThrow(NotFoundException::new);
            final int quantity = item.getQuantity();
            final int availableStock = inventoryReservationService.availableStock(product);
            if (quantity > availableStock) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        product.getProductName() + " has insufficient stock"
                );
            }
            lockedProducts.put(product.getProductId(), product);
        }
        final CheckoutQuoteDTO quote = couponService.quote(user.getEmail(), cartItems);

        final Order order = new Order();
        order.setOrderDate(OffsetDateTime.now());
        order.setOrderStatus("Pending");
        order.setTotalAmount(quote.getTotal());
        order.setUser(user);
        final String shippingAddress = checkoutRequest == null
                || checkoutRequest.getShippingAddress() == null
                || checkoutRequest.getShippingAddress().isBlank()
                ? user.getAddress()
                : checkoutRequest.getShippingAddress();
        order.setShippingAddress(shippingAddress);
        order.setPaymentMethod(checkoutRequest == null ? null : checkoutRequest.getPaymentMethod());
        order.setPaymentSummary(checkoutRequest == null ? null : checkoutRequest.getPaymentSummary());
        final Order savedOrder = ordersRepository.save(order);
        couponService.redeem(user, savedOrder, quote);

        if (checkoutRequest != null && Boolean.TRUE.equals(checkoutRequest.getSaveAddress())
                && shippingAddress != null && !shippingAddress.isBlank()) {
            user.setAddress(shippingAddress);
            usersRepository.save(user);
        }

        final Map<String, List<OrderItem>> itemsByMerchant = new LinkedHashMap<>();
        final Map<String, Merchant> merchantsByGroup = new LinkedHashMap<>();
        for (final CartItem item : cartItems) {
            final Product product = lockedProducts.get(item.getProduct().getProductId());
            final int quantity = item.getQuantity();

            final OrderItem detail = new OrderItem();
            detail.setOrder(savedOrder);
            detail.setProduct(product);
            detail.setCartQuantity(quantity);
            detail.setPrice(product.getPrice());
            detail.setFulfillmentStatus("Pending");
            final OrderItem savedDetail = orderDetailRepository.save(detail);
            final Merchant merchant = product.getMerchant();
            final String merchantKey = merchant == null ? "unassigned" : String.valueOf(merchant.getMerchantId());
            itemsByMerchant.computeIfAbsent(merchantKey, ignored -> new ArrayList<>()).add(savedDetail);
            merchantsByGroup.putIfAbsent(merchantKey, merchant);

            product.setStockQuantity(product.getStockQuantity() - quantity);
            product.setSales(product.getSales() + quantity);
            notificationService.notifyLowStockIfNeeded(product);
            productsRepository.save(product);
        }

        itemsByMerchant.forEach((merchantKey, orderItems) ->
                deliveryService.createPackageForOrder(savedOrder, merchantsByGroup.get(merchantKey), orderItems));

        notificationService.create(
                user,
                "ORDER_STATUS",
                "Order created",
                "Order #" + savedOrder.getOrderId() + " has been created."
        );
        merchantsByGroup.values().stream()
                .filter(merchant -> merchant != null)
                .distinct()
                .forEach(merchant -> notificationService.create(
                        merchant.getUser(),
                        "ORDER_STATUS",
                        "New store order",
                        "Order #" + savedOrder.getOrderId() + " includes products from your shop."
                ));

        cartItemsRepository.deleteAll(cartItems);
        return mapToView(savedOrder);
    }

    public void update(final Integer orderId, final OrderDTO ordersDTO) {
        final Order orders = ordersRepository.findById(orderId)
                .orElseThrow(NotFoundException::new);
        mapToEntity(ordersDTO, orders);
        ordersRepository.save(orders);
    }

    public void updateStatus(final Integer orderId, final String status) {
        final Order orders = ordersRepository.findById(orderId)
                .orElseThrow(NotFoundException::new);
        orders.setOrderStatus(normalizeStatus(status));
        ordersRepository.save(orders);
    }

    public void delete(final Integer orderId) {
        ordersRepository.deleteById(orderId);
    }

    private OrderDTO mapToDTO(final Order orders, final OrderDTO ordersDTO) {
        ordersDTO.setOrderId(orders.getOrderId());
        ordersDTO.setOrderDate(orders.getOrderDate());
        ordersDTO.setTotalAmount(orders.getTotalAmount());
        ordersDTO.setOrderStatus(orders.getOrderStatus());
        ordersDTO.setShippingAddress(orders.getShippingAddress());
        ordersDTO.setPaymentMethod(orders.getPaymentMethod());
        ordersDTO.setPaymentSummary(orders.getPaymentSummary());
        ordersDTO.setUser(orders.getUser() == null ? null : orders.getUser().getUserId());
        return ordersDTO;
    }

    private Order mapToEntity(final OrderDTO ordersDTO, final Order orders) {
        orders.setOrderDate(ordersDTO.getOrderDate());
        orders.setTotalAmount(ordersDTO.getTotalAmount());
        orders.setOrderStatus(ordersDTO.getOrderStatus());
        orders.setShippingAddress(ordersDTO.getShippingAddress());
        orders.setPaymentMethod(ordersDTO.getPaymentMethod());
        orders.setPaymentSummary(ordersDTO.getPaymentSummary());
        final AppUser user = ordersDTO.getUser() == null ? null : usersRepository.findById(ordersDTO.getUser())
                .orElseThrow(() -> new NotFoundException("user not found"));
        orders.setUser(user);
        return orders;
    }

    private OrderViewDTO mapToView(final Order orders) {
        return mapToView(orders, null);
    }

    private OrderViewDTO mapToView(final Order orders, final Integer visibleMerchantId) {
        final AppUser user = orders.getUser();
        final List<OrderItem> visibleOrderItems = orderDetailRepository.findAllByOrder(orders).stream()
                .filter(detail -> visibleMerchantId == null || belongsToMerchant(detail, visibleMerchantId))
                .toList();
        final List<OrderItemViewDTO> items = visibleOrderItems.stream()
                .map(detail -> {
                    final Product product = detail.getProduct();
                    final Merchant merchant = product.getMerchant();
                    return new OrderItemViewDTO(
                        detail.getOrderDetailId(),
                        product.getProductId(),
                        product.getProductName(),
                        detail.getCartQuantity(),
                        detail.getPrice(),
                        product.getProductImageUrl(),
                        merchant == null ? null : merchant.getMerchantId(),
                        merchant == null ? null : merchant.getShopName(),
                        normalizeStatus(detail.getFulfillmentStatus())
                    );
                })
                .toList();
        final BigDecimal visibleTotal = visibleMerchantId == null
                ? orders.getTotalAmount()
                : visibleOrderItems.stream()
                        .map(this::lineTotal)
                        .reduce(BigDecimal.ZERO, BigDecimal::add);
        final List<DeliveryPackageDTO> deliveries =
                deliveryService.findPackagesByOrder(orders).stream()
                        .filter(delivery -> visibleMerchantId == null
                                || visibleMerchantId.equals(delivery.getMerchantId()))
                        .map(delivery -> visibleMerchantId == null
                                ? delivery
                                : redactMerchantDelivery(delivery))
                        .toList();
        return new OrderViewDTO(
                orders.getOrderId(),
                orders.getOrderDate(),
                visibleTotal,
                orders.getOrderStatus(),
                visibleMerchantId == null && user != null ? user.getUserId() : null,
                visibleMerchantId == null && user != null ? (user.getFirstName() + " " + user.getLastName()).trim() : null,
                visibleMerchantId == null
                        ? (orders.getShippingAddress() == null ? (user == null ? null : user.getAddress()) : orders.getShippingAddress())
                        : null,
                orders.getPaymentMethod(),
                orders.getPaymentSummary(),
                items,
                deliveries
        );
    }

    private DeliveryPackageDTO redactMerchantDelivery(final DeliveryPackageDTO delivery) {
        return new DeliveryPackageDTO(
                delivery.getDeliveryPackageId(),
                delivery.getOrderId(),
                delivery.getMerchantId(),
                delivery.getShopName(),
                delivery.getStatus(),
                delivery.getCreatedAt(),
                delivery.getUpdatedAt(),
                delivery.getAssignedAt(),
                delivery.getDeliveredAt(),
                null,
                null,
                null,
                null,
                null,
                null,
                delivery.getItems(),
                (delivery.getEvents() == null ? List.<DeliveryEventDTO>of() : delivery.getEvents()).stream()
                        .map(this::redactMerchantDeliveryEvent)
                        .toList()
        );
    }

    private DeliveryEventDTO redactMerchantDeliveryEvent(final DeliveryEventDTO event) {
        return new DeliveryEventDTO(
                event.getDeliveryEventId(),
                event.getStatus(),
                event.getNote(),
                event.getCreatedAt(),
                null,
                null
        );
    }

    private boolean belongsToMerchant(final OrderItem orderItem, final Integer merchantId) {
        final Product product = orderItem.getProduct();
        final Merchant merchant = product == null ? null : product.getMerchant();
        return merchant != null && merchantId.equals(merchant.getMerchantId());
    }

    private BigDecimal lineTotal(final OrderItem orderItem) {
        final BigDecimal price = orderItem.getPrice() == null ? BigDecimal.ZERO : orderItem.getPrice();
        final Integer quantity = orderItem.getCartQuantity();
        return price.multiply(BigDecimal.valueOf(quantity == null ? 0 : quantity));
    }

    public ReferencedWarning getReferencedWarning(final Integer orderId) {
        final ReferencedWarning referencedWarning = new ReferencedWarning();
        final Order orders = ordersRepository.findById(orderId)
                .orElseThrow(NotFoundException::new);
        final OrderItem orderOrderDetail = orderDetailRepository.findFirstByOrder(orders);
        if (orderOrderDetail != null) {
            referencedWarning.setKey("orders.orderDetail.order.referenced");
            referencedWarning.addParam(orderOrderDetail.getOrderDetailId());
            return referencedWarning;
        }
        return null;
    }

    private String normalizeStatus(final String status) {
        return status == null || status.isBlank() ? "Pending" : status;
    }

}
