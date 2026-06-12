package ru.kroblus.my_mall.security;

import java.util.Objects;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import ru.kroblus.my_mall.entity.AppUser;
import ru.kroblus.my_mall.entity.DeliveryPackage;
import ru.kroblus.my_mall.entity.Merchant;
import ru.kroblus.my_mall.entity.Order;
import ru.kroblus.my_mall.entity.ProductReview;
import ru.kroblus.my_mall.repository.AdminRepository;
import ru.kroblus.my_mall.repository.DeliveryPackageRepository;
import ru.kroblus.my_mall.repository.DeliveryPersonRepository;
import ru.kroblus.my_mall.repository.MerchantRepository;
import ru.kroblus.my_mall.repository.OrderItemRepository;
import ru.kroblus.my_mall.repository.OrderRepository;
import ru.kroblus.my_mall.repository.ProductRepository;
import ru.kroblus.my_mall.repository.ProductReviewRepository;
import ru.kroblus.my_mall.repository.UserRepository;

@Component("requestAuthorization")
public class RequestAuthorization {

    private final UserRepository userRepository;
    private final AdminRepository adminRepository;
    private final MerchantRepository merchantRepository;
    private final DeliveryPersonRepository deliveryPersonRepository;
    private final DeliveryPackageRepository deliveryPackageRepository;
    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;
    private final ProductRepository productRepository;
    private final ProductReviewRepository productReviewRepository;

    public RequestAuthorization(final UserRepository userRepository,
            final AdminRepository adminRepository,
            final MerchantRepository merchantRepository,
            final DeliveryPersonRepository deliveryPersonRepository,
            final DeliveryPackageRepository deliveryPackageRepository,
            final OrderRepository orderRepository,
            final OrderItemRepository orderItemRepository,
            final ProductRepository productRepository,
            final ProductReviewRepository productReviewRepository) {
        this.userRepository = userRepository;
        this.adminRepository = adminRepository;
        this.merchantRepository = merchantRepository;
        this.deliveryPersonRepository = deliveryPersonRepository;
        this.deliveryPackageRepository = deliveryPackageRepository;
        this.orderRepository = orderRepository;
        this.orderItemRepository = orderItemRepository;
        this.productRepository = productRepository;
        this.productReviewRepository = productReviewRepository;
    }

    public boolean isAdmin() {
        final AppUser user = currentUser();
        return user != null && adminRepository.findFirstByUser(user) != null;
    }

    public boolean isSelf(final Integer userId) {
        final AppUser user = currentUser();
        return user != null && Objects.equals(user.getUserId(), userId);
    }

    public boolean isSelfOrAdmin(final Integer userId) {
        return isAdmin() || isSelf(userId);
    }

    public boolean canUseOptionalUser(final Integer userId) {
        return userId == null || isSelfOrAdmin(userId);
    }

    public boolean canReadMerchantByUser(final Integer userId) {
        return isSelfOrAdmin(userId);
    }

    public boolean canManageMerchant(final Integer merchantId) {
        if (isAdmin()) {
            return true;
        }
        final AppUser user = currentUser();
        return user != null && merchantId != null
                && merchantRepository.findById(merchantId)
                        .map(Merchant::getUser)
                        .map(AppUser::getUserId)
                        .filter(user.getUserId()::equals)
                        .isPresent();
    }

    public boolean canCreateProduct(final Integer merchantId) {
        return canManageMerchant(merchantId);
    }

    public boolean canManageProduct(final Integer productId) {
        if (isAdmin()) {
            return true;
        }
        return productId != null && productRepository.findById(productId)
                .map(product -> product.getMerchant().getMerchantId())
                .map(this::canManageMerchant)
                .orElse(false);
    }

    public boolean canViewOrder(final Integer orderId) {
        if (isAdmin()) {
            return true;
        }
        final AppUser user = currentUser();
        if (user == null || orderId == null) {
            return false;
        }
        final Order order = orderRepository.findById(orderId).orElse(null);
        if (order == null) {
            return false;
        }
        if (Objects.equals(order.getUser().getUserId(), user.getUserId())) {
            return true;
        }
        return orderItemRepository.findAllByOrder(order).stream()
                .map(orderItem -> orderItem.getProduct().getMerchant().getMerchantId())
                .anyMatch(this::canManageMerchant);
    }

    public boolean canManageOrderItem(final Integer orderItemId) {
        if (isAdmin()) {
            return true;
        }
        return orderItemId != null && orderItemRepository.findById(orderItemId)
                .map(orderItem -> orderItem.getProduct().getMerchant().getMerchantId())
                .map(this::canManageMerchant)
                .orElse(false);
    }

    public boolean canManageDeliveryPerson(final Integer deliveryPersonId) {
        if (isAdmin()) {
            return true;
        }
        final AppUser user = currentUser();
        return user != null && deliveryPersonId != null
                && deliveryPersonRepository.findById(deliveryPersonId)
                        .map(deliveryPerson -> deliveryPerson.getUser().getUserId())
                        .filter(user.getUserId()::equals)
                        .isPresent();
    }

    public boolean canListDeliveryPackages(final Integer deliveryPersonId) {
        return isAdmin() || canManageDeliveryPerson(deliveryPersonId);
    }

    public Integer currentDeliveryPersonId() {
        final AppUser user = currentUser();
        if (user == null) {
            return null;
        }
        final var deliveryPerson = deliveryPersonRepository.findFirstByUser(user);
        return deliveryPerson == null ? null : deliveryPerson.getDeliveryPersonId();
    }

    public boolean canManageDeliveryPackage(final Integer deliveryPackageId) {
        if (isAdmin()) {
            return true;
        }
        return deliveryPackageId != null && deliveryPackageRepository.findById(deliveryPackageId)
                .map(DeliveryPackage::getDeliveryPerson)
                .map(deliveryPerson -> canManageDeliveryPerson(deliveryPerson.getDeliveryPersonId()))
                .orElse(false);
    }

    public boolean canViewDeliveryTracking(final Integer deliveryPackageId) {
        if (isAdmin()) {
            return true;
        }
        final AppUser user = currentUser();
        if (user == null || deliveryPackageId == null) {
            return false;
        }
        return deliveryPackageRepository.findById(deliveryPackageId)
                .map(deliveryPackage -> {
                    final boolean ownsOrder = Objects.equals(
                            deliveryPackage.getOrder().getUser().getUserId(),
                            user.getUserId());
                    final boolean assignedDeliveryPerson = deliveryPackage.getDeliveryPerson() != null
                            && Objects.equals(
                                    deliveryPackage.getDeliveryPerson().getUser().getUserId(),
                                    user.getUserId());
                    return ownsOrder || assignedDeliveryPerson;
                })
                .orElse(false);
    }

    public boolean canManageReview(final Integer reviewId) {
        if (isAdmin()) {
            return true;
        }
        final AppUser user = currentUser();
        return user != null && reviewId != null
                && productReviewRepository.findById(reviewId)
                        .map(ProductReview::getUser)
                        .map(AppUser::getUserId)
                        .filter(user.getUserId()::equals)
                        .isPresent();
    }

    private AppUser currentUser() {
        final Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()
                || "anonymousUser".equals(authentication.getPrincipal())) {
            return null;
        }
        return userRepository.findByEmail(authentication.getName());
    }
}
