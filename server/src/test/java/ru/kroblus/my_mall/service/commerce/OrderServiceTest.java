package ru.kroblus.my_mall.service.commerce;

import ru.kroblus.my_mall.service.delivery.DeliveryService;
import ru.kroblus.my_mall.service.notification.NotificationService;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Sort;
import ru.kroblus.my_mall.dto.response.DeliveryEventDTO;
import ru.kroblus.my_mall.dto.response.DeliveryPackageDTO;
import ru.kroblus.my_mall.entity.Admin;
import ru.kroblus.my_mall.entity.AppUser;
import ru.kroblus.my_mall.entity.Merchant;
import ru.kroblus.my_mall.entity.Order;
import ru.kroblus.my_mall.entity.OrderItem;
import ru.kroblus.my_mall.entity.Product;
import ru.kroblus.my_mall.repository.AdminRepository;
import ru.kroblus.my_mall.repository.CartItemRepository;
import ru.kroblus.my_mall.repository.CartRepository;
import ru.kroblus.my_mall.repository.MerchantRepository;
import ru.kroblus.my_mall.repository.OrderItemRepository;
import ru.kroblus.my_mall.repository.OrderRepository;
import ru.kroblus.my_mall.repository.ProductRepository;
import ru.kroblus.my_mall.repository.UserRepository;

@ExtendWith(MockitoExtension.class)
class OrderServiceTest {

    @Mock private OrderRepository ordersRepository;
    @Mock private UserRepository usersRepository;
    @Mock private OrderItemRepository orderDetailRepository;
    @Mock private CartRepository cartsRepository;
    @Mock private CartItemRepository cartItemsRepository;
    @Mock private ProductRepository productsRepository;
    @Mock private DeliveryService deliveryService;
    @Mock private AdminRepository adminRepository;
    @Mock private MerchantRepository merchantRepository;
    @Mock private NotificationService notificationService;
    @Mock private InventoryReservationService inventoryReservationService;
    @Mock private CouponService couponService;

    @InjectMocks private OrderService orderService;

    @Test
    void merchantOrderListOnlyIncludesOwnItemsDeliveriesAndLineTotal() {
        final AppUser merchantUser = user("merchant@example.com", 5);
        final Merchant merchant = merchant(7, merchantUser, "Own shop");
        final Merchant otherMerchant = merchant(8, user("other@example.com", 6), "Other shop");
        final Order order = order(41);
        final OrderItem ownItem = item(101, "Own product", merchant, 2, "40.00");
        final OrderItem otherItem = item(202, "Other product", otherMerchant, 3, "30.00");

        when(usersRepository.findByEmail("merchant@example.com")).thenReturn(merchantUser);
        when(merchantRepository.findFirstByUser(merchantUser)).thenReturn(merchant);
        when(ordersRepository.findAll(any(Sort.class))).thenReturn(List.of(order));
        when(orderDetailRepository.findAllByOrder(order)).thenReturn(List.of(ownItem, otherItem));
        when(deliveryService.findPackagesByOrder(order)).thenReturn(List.of(
                delivery(701, merchant.getMerchantId()),
                delivery(702, otherMerchant.getMerchantId())
        ));

        final var result = orderService.findVisibleViews("merchant@example.com");

        assertThat(result).hasSize(1);
        final var view = result.get(0);
        assertThat(view.getTotalAmount()).isEqualByComparingTo("80.00");
        assertThat(view.getUserId()).isNull();
        assertThat(view.getUserName()).isNull();
        assertThat(view.getBillingAddress()).isNull();
        assertThat(view.getItems()).extracting("productId").containsExactly(101);
        assertThat(view.getDeliveries()).extracting("deliveryPackageId").containsExactly(701);
        final DeliveryPackageDTO merchantDelivery = view.getDeliveries().get(0);
        assertThat(merchantDelivery.getStatus()).isEqualTo("Preparing");
        assertThat(merchantDelivery.getShippingAddress()).isNull();
        assertThat(merchantDelivery.getUserId()).isNull();
        assertThat(merchantDelivery.getUserName()).isNull();
        assertThat(merchantDelivery.getDeliveryPersonId()).isNull();
        assertThat(merchantDelivery.getDeliveryPersonName()).isNull();
        assertThat(merchantDelivery.getDeliveryPersonPhone()).isNull();
        assertThat(merchantDelivery.getEvents()).hasSize(1);
        assertThat(merchantDelivery.getEvents().get(0).getStatus()).isEqualTo("Preparing");
        assertThat(merchantDelivery.getEvents().get(0).getDeliveryPersonId()).isNull();
        assertThat(merchantDelivery.getEvents().get(0).getDeliveryPersonName()).isNull();
    }

    @Test
    void adminOrderListKeepsWholeOrderView() {
        final AppUser adminUser = user("admin@example.com", 1);
        final Admin admin = new Admin();
        admin.setUser(adminUser);
        final Merchant firstMerchant = merchant(7, user("merchant@example.com", 5), "Own shop");
        final Merchant secondMerchant = merchant(8, user("other@example.com", 6), "Other shop");
        final Order order = order(42);

        when(usersRepository.findByEmail("admin@example.com")).thenReturn(adminUser);
        when(adminRepository.findFirstByUser(adminUser)).thenReturn(admin);
        when(ordersRepository.findAll(any(Sort.class))).thenReturn(List.of(order));
        when(orderDetailRepository.findAllByOrder(order)).thenReturn(List.of(
                item(101, "First product", firstMerchant, 2, "40.00"),
                item(202, "Second product", secondMerchant, 3, "30.00")
        ));
        when(deliveryService.findPackagesByOrder(order)).thenReturn(List.of(
                delivery(701, firstMerchant.getMerchantId()),
                delivery(702, secondMerchant.getMerchantId())
        ));

        final var result = orderService.findVisibleViews("admin@example.com");

        assertThat(result).hasSize(1);
        final var view = result.get(0);
        assertThat(view.getTotalAmount()).isEqualByComparingTo("170.00");
        assertThat(view.getUserId()).isEqualTo(9);
        assertThat(view.getUserName()).isEqualTo("User 9");
        assertThat(view.getBillingAddress()).isEqualTo("Buyer address");
        assertThat(view.getItems()).extracting("productId").containsExactly(101, 202);
        assertThat(view.getDeliveries()).extracting("deliveryPackageId").containsExactly(701, 702);
        assertThat(view.getDeliveries().get(0).getShippingAddress()).isEqualTo("Buyer address");
        assertThat(view.getDeliveries().get(0).getDeliveryPersonPhone()).isEqualTo("18800000000");
        assertThat(view.getDeliveries().get(0).getEvents().get(0).getDeliveryPersonId()).isEqualTo(90);
    }

    private AppUser user(final String email, final Integer userId) {
        final AppUser user = new AppUser();
        user.setUserId(userId);
        user.setEmail(email);
        user.setFirstName("User");
        user.setLastName(String.valueOf(userId));
        return user;
    }

    private Merchant merchant(final Integer merchantId, final AppUser user, final String shopName) {
        final Merchant merchant = new Merchant();
        merchant.setMerchantId(merchantId);
        merchant.setUser(user);
        merchant.setShopName(shopName);
        return merchant;
    }

    private Order order(final Integer orderId) {
        final Order order = new Order();
        order.setOrderId(orderId);
        order.setOrderDate(OffsetDateTime.parse("2026-06-06T10:00:00Z"));
        order.setOrderStatus("Pending");
        order.setTotalAmount(new BigDecimal("170.00"));
        order.setShippingAddress("Buyer address");
        order.setUser(user("buyer@example.com", 9));
        return order;
    }

    private OrderItem item(
            final Integer productId,
            final String productName,
            final Merchant merchant,
            final Integer quantity,
            final String price) {
        final Product product = new Product();
        product.setProductId(productId);
        product.setProductName(productName);
        product.setMerchant(merchant);
        final OrderItem item = new OrderItem();
        item.setOrderDetailId(productId + 1000);
        item.setProduct(product);
        item.setCartQuantity(quantity);
        item.setPrice(new BigDecimal(price));
        item.setFulfillmentStatus("Preparing");
        return item;
    }

    private DeliveryPackageDTO delivery(final Integer deliveryPackageId, final Integer merchantId) {
        return new DeliveryPackageDTO(
                deliveryPackageId,
                41,
                merchantId,
                "Shop " + merchantId,
                "Preparing",
                null,
                null,
                null,
                null,
                90,
                "Drew Driver",
                "18800000000",
                "Buyer address",
                9,
                "Buyer",
                List.of(),
                List.of(new DeliveryEventDTO(
                        801,
                        "Preparing",
                        "Package created and assigned automatically.",
                        OffsetDateTime.parse("2026-06-06T10:05:00Z"),
                        90,
                        "Drew Driver"
                ))
        );
    }
}
