package ru.kroblus.my_mall.service;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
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
import ru.kroblus.my_mall.dto.response.OrderItemViewDTO;
import ru.kroblus.my_mall.dto.response.OrderViewDTO;
import ru.kroblus.my_mall.repository.CartItemRepository;
import ru.kroblus.my_mall.repository.CartRepository;
import ru.kroblus.my_mall.repository.OrderItemRepository;
import ru.kroblus.my_mall.repository.OrderRepository;
import ru.kroblus.my_mall.repository.ProductRepository;
import ru.kroblus.my_mall.repository.UserRepository;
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

    public OrderService(final OrderRepository ordersRepository,
            final UserRepository usersRepository,
            final OrderItemRepository orderDetailRepository,
            final CartRepository cartsRepository,
            final CartItemRepository cartItemsRepository,
            final ProductRepository productsRepository) {
        this.ordersRepository = ordersRepository;
        this.usersRepository = usersRepository;
        this.orderDetailRepository = orderDetailRepository;
        this.cartsRepository = cartsRepository;
        this.cartItemsRepository = cartItemsRepository;
        this.productsRepository = productsRepository;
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

        BigDecimal totalAmount = BigDecimal.ZERO;
        for (final CartItem item : cartItems) {
            final Product product = item.getProduct();
            final int quantity = item.getQuantity();
            final int availableStock = product.getStockQuantity() == null ? 0 : product.getStockQuantity();
            if (quantity > availableStock) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        product.getProductName() + " has insufficient stock"
                );
            }
            totalAmount = totalAmount.add(product.getPrice().multiply(BigDecimal.valueOf(quantity)));
        }

        final Order order = new Order();
        order.setOrderDate(OffsetDateTime.now());
        order.setOrderStatus("Pending");
        order.setTotalAmount(totalAmount);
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

        if (checkoutRequest != null && Boolean.TRUE.equals(checkoutRequest.getSaveAddress())
                && shippingAddress != null && !shippingAddress.isBlank()) {
            user.setAddress(shippingAddress);
            usersRepository.save(user);
        }

        for (final CartItem item : cartItems) {
            final Product product = item.getProduct();
            final int quantity = item.getQuantity();

            final OrderItem detail = new OrderItem();
            detail.setOrder(savedOrder);
            detail.setProduct(product);
            detail.setCartQuantity(quantity);
            detail.setPrice(product.getPrice());
            detail.setFulfillmentStatus("Pending");
            orderDetailRepository.save(detail);

            product.setStockQuantity(product.getStockQuantity() - quantity);
            product.setSales(product.getSales() + quantity);
            productsRepository.save(product);
        }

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
        final AppUser user = orders.getUser();
        final List<OrderItemViewDTO> items = orderDetailRepository.findAllByOrder(orders).stream()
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
        return new OrderViewDTO(
                orders.getOrderId(),
                orders.getOrderDate(),
                orders.getTotalAmount(),
                orders.getOrderStatus(),
                user == null ? null : user.getUserId(),
                user == null ? null : (user.getFirstName() + " " + user.getLastName()).trim(),
                orders.getShippingAddress() == null ? (user == null ? null : user.getAddress()) : orders.getShippingAddress(),
                orders.getPaymentMethod(),
                orders.getPaymentSummary(),
                items
        );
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
