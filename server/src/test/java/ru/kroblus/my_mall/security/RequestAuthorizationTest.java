package ru.kroblus.my_mall.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import ru.kroblus.my_mall.entity.Admin;
import ru.kroblus.my_mall.entity.AppUser;
import ru.kroblus.my_mall.entity.DeliveryPackage;
import ru.kroblus.my_mall.entity.DeliveryPerson;
import ru.kroblus.my_mall.entity.Merchant;
import ru.kroblus.my_mall.entity.Order;
import ru.kroblus.my_mall.repository.AdminRepository;
import ru.kroblus.my_mall.repository.DeliveryPackageRepository;
import ru.kroblus.my_mall.repository.DeliveryPersonRepository;
import ru.kroblus.my_mall.repository.MerchantRepository;
import ru.kroblus.my_mall.repository.OrderItemRepository;
import ru.kroblus.my_mall.repository.OrderRepository;
import ru.kroblus.my_mall.repository.ProductRepository;
import ru.kroblus.my_mall.repository.ProductReviewRepository;
import ru.kroblus.my_mall.repository.UserRepository;

@ExtendWith(MockitoExtension.class)
class RequestAuthorizationTest {

    @Mock private UserRepository userRepository;
    @Mock private AdminRepository adminRepository;
    @Mock private MerchantRepository merchantRepository;
    @Mock private DeliveryPersonRepository deliveryPersonRepository;
    @Mock private DeliveryPackageRepository deliveryPackageRepository;
    @Mock private OrderRepository orderRepository;
    @Mock private OrderItemRepository orderItemRepository;
    @Mock private ProductRepository productRepository;
    @Mock private ProductReviewRepository productReviewRepository;

    @InjectMocks private RequestAuthorization requestAuthorization;

    private AppUser buyer;

    @BeforeEach
    void setUp() {
        buyer = user(7, "buyer@example.com");
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void userIdMustMatchCurrentSession() {
        authenticate(buyer);

        assertThat(requestAuthorization.isSelfOrAdmin(7)).isTrue();
        assertThat(requestAuthorization.isSelfOrAdmin(8)).isFalse();
    }

    @Test
    void buyerCanReadTrackingForOwnOrder() {
        authenticate(buyer);
        final Order order = new Order();
        order.setUser(buyer);
        final DeliveryPackage deliveryPackage = new DeliveryPackage();
        deliveryPackage.setOrder(order);
        when(deliveryPackageRepository.findById(31)).thenReturn(Optional.of(deliveryPackage));

        assertThat(requestAuthorization.canViewDeliveryTracking(31)).isTrue();
    }

    @Test
    void adminCanReadTrackingWithoutOwningOrderOrDeliveryAssignment() {
        final AppUser adminUser = user(1, "admin@example.com");
        authenticate(adminUser);
        final Admin admin = new Admin();
        admin.setUser(adminUser);
        when(adminRepository.findFirstByUser(adminUser)).thenReturn(admin);

        assertThat(requestAuthorization.canViewDeliveryTracking(31)).isTrue();
    }

    @Test
    void assignedDeliveryPersonCanReadTracking() {
        final AppUser driver = user(9, "driver@example.com");
        authenticate(driver);
        final Order order = new Order();
        order.setUser(buyer);
        final DeliveryPerson deliveryPerson = new DeliveryPerson();
        deliveryPerson.setUser(driver);
        final DeliveryPackage deliveryPackage = new DeliveryPackage();
        deliveryPackage.setOrder(order);
        deliveryPackage.setDeliveryPerson(deliveryPerson);
        when(deliveryPackageRepository.findById(31)).thenReturn(Optional.of(deliveryPackage));

        assertThat(requestAuthorization.canViewDeliveryTracking(31)).isTrue();
    }

    @Test
    void merchantCannotReadPreciseTrackingForMerchantPackage() {
        final AppUser merchantUser = user(12, "merchant@example.com");
        authenticate(merchantUser);
        final Merchant merchant = new Merchant();
        merchant.setUser(merchantUser);
        merchant.setMerchantId(21);

        final Order order = new Order();
        order.setUser(buyer);
        final DeliveryPerson deliveryPerson = new DeliveryPerson();
        deliveryPerson.setUser(user(9, "driver@example.com"));
        final DeliveryPackage deliveryPackage = new DeliveryPackage();
        deliveryPackage.setOrder(order);
        deliveryPackage.setMerchant(merchant);
        deliveryPackage.setDeliveryPerson(deliveryPerson);
        when(deliveryPackageRepository.findById(31)).thenReturn(Optional.of(deliveryPackage));

        assertThat(requestAuthorization.canViewDeliveryTracking(31)).isFalse();
    }

    @Test
    void missingPackageCannotBeTrackedByRegularUser() {
        authenticate(buyer);
        when(deliveryPackageRepository.findById(31)).thenReturn(Optional.empty());

        assertThat(requestAuthorization.canViewDeliveryTracking(31)).isFalse();
    }

    @Test
    void unrelatedUserCannotReadTracking() {
        authenticate(buyer);
        final Order order = new Order();
        order.setUser(user(8, "other@example.com"));
        final DeliveryPerson deliveryPerson = new DeliveryPerson();
        deliveryPerson.setUser(user(9, "driver@example.com"));
        final DeliveryPackage deliveryPackage = new DeliveryPackage();
        deliveryPackage.setOrder(order);
        deliveryPackage.setDeliveryPerson(deliveryPerson);
        when(deliveryPackageRepository.findById(31)).thenReturn(Optional.of(deliveryPackage));

        assertThat(requestAuthorization.canViewDeliveryTracking(31)).isFalse();
    }

    private void authenticate(final AppUser user) {
        SecurityContextHolder.getContext().setAuthentication(
                UsernamePasswordAuthenticationToken.authenticated(user.getEmail(), null, List.of()));
        when(userRepository.findByEmail(user.getEmail())).thenReturn(user);
    }

    private AppUser user(final int id, final String email) {
        final AppUser user = new AppUser();
        user.setUserId(id);
        user.setEmail(email);
        return user;
    }
}
