package ru.kroblus.my_mall.service.delivery;

import ru.kroblus.my_mall.service.notification.NotificationService;
import java.time.OffsetDateTime;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import ru.kroblus.my_mall.dto.response.DeliveryEventDTO;
import ru.kroblus.my_mall.dto.response.DeliveryPackageDTO;
import ru.kroblus.my_mall.dto.response.OrderItemViewDTO;
import ru.kroblus.my_mall.entity.AppUser;
import ru.kroblus.my_mall.entity.DeliveryEvent;
import ru.kroblus.my_mall.entity.DeliveryPackage;
import ru.kroblus.my_mall.entity.DeliveryPerson;
import ru.kroblus.my_mall.entity.Merchant;
import ru.kroblus.my_mall.entity.Order;
import ru.kroblus.my_mall.entity.OrderItem;
import ru.kroblus.my_mall.entity.Product;
import ru.kroblus.my_mall.exception.NotFoundException;
import ru.kroblus.my_mall.repository.DeliveryEventRepository;
import ru.kroblus.my_mall.repository.DeliveryPackageRepository;
import ru.kroblus.my_mall.repository.DeliveryPersonRepository;
import ru.kroblus.my_mall.repository.OrderItemRepository;
import ru.kroblus.my_mall.repository.OrderRepository;


@Service
public class DeliveryService {

    public static final String STATUS_PREPARING = "Preparing";
    public static final String STATUS_READY_FOR_PICKUP = "ReadyForPickup";
    public static final String STATUS_PICKED_UP = "PickedUp";
    public static final String STATUS_IN_TRANSIT = "InTransit";
    public static final String STATUS_DELIVERED = "Delivered";
    public static final String STATUS_CANCELLED = "Cancelled";

    private static final Set<String> VALID_STATUSES = Set.of(
            STATUS_PREPARING.toLowerCase(Locale.ROOT),
            STATUS_READY_FOR_PICKUP.toLowerCase(Locale.ROOT),
            STATUS_PICKED_UP.toLowerCase(Locale.ROOT),
            STATUS_IN_TRANSIT.toLowerCase(Locale.ROOT),
            STATUS_DELIVERED.toLowerCase(Locale.ROOT),
            STATUS_CANCELLED.toLowerCase(Locale.ROOT)
    );

    private static final Map<String, String> NEXT_DELIVERY_STATUS = Map.of(
            STATUS_PREPARING, STATUS_READY_FOR_PICKUP,
            STATUS_READY_FOR_PICKUP, STATUS_PICKED_UP,
            STATUS_PICKED_UP, STATUS_IN_TRANSIT,
            STATUS_IN_TRANSIT, STATUS_DELIVERED
    );

    private final DeliveryPersonRepository deliveryPersonRepository;
    private final DeliveryPackageRepository deliveryPackageRepository;
    private final DeliveryEventRepository deliveryEventRepository;
    private final OrderItemRepository orderItemRepository;
    private final OrderRepository orderRepository;
    private final NotificationService notificationService;

    public DeliveryService(
            final DeliveryPersonRepository deliveryPersonRepository,
            final DeliveryPackageRepository deliveryPackageRepository,
            final DeliveryEventRepository deliveryEventRepository,
            final OrderItemRepository orderItemRepository,
            final OrderRepository orderRepository,
            final NotificationService notificationService) {
        this.deliveryPersonRepository = deliveryPersonRepository;
        this.deliveryPackageRepository = deliveryPackageRepository;
        this.deliveryEventRepository = deliveryEventRepository;
        this.orderItemRepository = orderItemRepository;
        this.orderRepository = orderRepository;
        this.notificationService = notificationService;
    }

    @Transactional(readOnly = true)
    public List<DeliveryPackageDTO> findPackages(
            final Integer deliveryPersonId,
            final Integer orderId,
            final String status) {
        return deliveryPackageRepository.findAll(Sort.by("deliveryPackageId").descending()).stream()
                .filter(deliveryPackage -> deliveryPersonId == null
                        || deliveryPackage.getDeliveryPerson() != null
                        && deliveryPersonId.equals(deliveryPackage.getDeliveryPerson().getDeliveryPersonId()))
                .filter(deliveryPackage -> orderId == null
                        || deliveryPackage.getOrder() != null
                        && orderId.equals(deliveryPackage.getOrder().getOrderId()))
                .filter(deliveryPackage -> status == null || status.isBlank()
                        || normalizeStatus(status).equals(deliveryPackage.getStatus()))
                .map(this::mapToDTO)
                .toList();
    }

    @Transactional
    public DeliveryPackage createPackageForOrder(
            final Order order,
            final Merchant merchant,
            final List<OrderItem> orderItems) {
        final OffsetDateTime now = OffsetDateTime.now();
        final DeliveryPerson deliveryPerson = chooseDeliveryPerson();
        final DeliveryPackage deliveryPackage = new DeliveryPackage();
        deliveryPackage.setOrder(order);
        deliveryPackage.setMerchant(merchant);
        deliveryPackage.setStatus(STATUS_PREPARING);
        deliveryPackage.setCreatedAt(now);
        deliveryPackage.setUpdatedAt(now);
        deliveryPackage.setDeliveryPerson(deliveryPerson);
        deliveryPackage.setAssignedAt(deliveryPerson == null ? null : now);
        final DeliveryPackage savedPackage = deliveryPackageRepository.save(deliveryPackage);

        orderItems.forEach(orderItem -> orderItem.setDeliveryPackage(savedPackage));
        orderItemRepository.saveAll(orderItems);
        recordEvent(
                savedPackage,
                STATUS_PREPARING,
                deliveryPerson == null
                        ? "Package created and waiting for an available delivery person."
                        : "Package created and assigned automatically.",
                deliveryPerson
        );
        return savedPackage;
    }

    @Transactional
    public DeliveryPackageDTO retryAssignment(final Integer deliveryPackageId) {
        final DeliveryPackage deliveryPackage = deliveryPackageRepository.findById(deliveryPackageId)
                .orElseThrow(() -> new NotFoundException("delivery package not found"));
        if (deliveryPackage.getDeliveryPerson() != null) {
            return mapToDTO(deliveryPackage);
        }

        final DeliveryPerson deliveryPerson = chooseDeliveryPerson();
        if (deliveryPerson == null) {
            recordEvent(deliveryPackage, deliveryPackage.getStatus(), "No active delivery person is available.", null);
            return mapToDTO(deliveryPackage);
        }

        final OffsetDateTime now = OffsetDateTime.now();
        deliveryPackage.setDeliveryPerson(deliveryPerson);
        deliveryPackage.setAssignedAt(now);
        deliveryPackage.setUpdatedAt(now);
        deliveryPackageRepository.save(deliveryPackage);
        recordEvent(deliveryPackage, deliveryPackage.getStatus(), "Package assigned automatically.", deliveryPerson);
        return mapToDTO(deliveryPackage);
    }

    @Transactional
    public DeliveryPackageDTO updateStatus(
            final Integer deliveryPackageId,
            final String status,
            final Integer deliveryPersonId) {
        final DeliveryPackage deliveryPackage = deliveryPackageRepository.findById(deliveryPackageId)
                .orElseThrow(() -> new NotFoundException("delivery package not found"));
        final String nextStatus = normalizeStatus(status);
        validateDeliveryOwner(deliveryPackage, deliveryPersonId);
        validateDeliveryProgression(deliveryPackage, nextStatus, deliveryPersonId);

        final OffsetDateTime now = OffsetDateTime.now();
        deliveryPackage.setStatus(nextStatus);
        deliveryPackage.setUpdatedAt(now);
        if (STATUS_DELIVERED.equals(nextStatus)) {
            deliveryPackage.setDeliveredAt(now);
        } else {
            deliveryPackage.setDeliveredAt(null);
        }
        deliveryPackageRepository.save(deliveryPackage);
        recordEvent(deliveryPackage, nextStatus, "Delivery status updated.", deliveryPackage.getDeliveryPerson());
        synchronizeOrderAfterStatus(deliveryPackage, nextStatus);
        notificationService.create(
                deliveryPackage.getOrder().getUser(),
                "DELIVERY_STATUS",
                "Delivery status updated",
                "Package #" + deliveryPackage.getDeliveryPackageId() + " is now " + nextStatus + "."
        );
        return mapToDTO(deliveryPackage);
    }

    @Transactional(readOnly = true)
    public List<DeliveryPackageDTO> findPackagesByOrder(final Order order) {
        return deliveryPackageRepository.findAllByOrder(order).stream()
                .sorted(Comparator.comparing(DeliveryPackage::getDeliveryPackageId))
                .map(this::mapToDTO)
                .toList();
    }

    private DeliveryPerson chooseDeliveryPerson() {
        return deliveryPersonRepository.findAllByActiveTrueOrderByDeliveryPersonId().stream()
                .min(Comparator
                        .comparingLong(deliveryPackageRepository::countActivePackages)
                        .thenComparing(DeliveryPerson::getDeliveryPersonId))
                .orElse(null);
    }

    private void validateDeliveryOwner(
            final DeliveryPackage deliveryPackage,
            final Integer deliveryPersonId) {
        if (deliveryPersonId == null) {
            return;
        }
        if (deliveryPackage.getDeliveryPerson() == null
                || !deliveryPersonId.equals(deliveryPackage.getDeliveryPerson().getDeliveryPersonId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "delivery package is not assigned to this delivery person");
        }
    }

    private void validateDeliveryProgression(
            final DeliveryPackage deliveryPackage,
            final String nextStatus,
            final Integer deliveryPersonId) {
        if (deliveryPersonId == null) {
            return;
        }
        final String expectedStatus = NEXT_DELIVERY_STATUS.get(deliveryPackage.getStatus());
        if (!nextStatus.equals(expectedStatus)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    expectedStatus == null
                            ? "delivery package has no next status"
                            : "delivery status must advance to " + expectedStatus
            );
        }
    }

    private String normalizeStatus(final String status) {
        final String value = status == null ? "" : status.trim();
        if (value.isBlank()) {
            return STATUS_PREPARING;
        }
        final String lowerValue = value.toLowerCase(Locale.ROOT);
        if (!VALID_STATUSES.contains(lowerValue)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "invalid delivery status");
        }
        return switch (lowerValue) {
            case "readyforpickup" -> STATUS_READY_FOR_PICKUP;
            case "pickedup" -> STATUS_PICKED_UP;
            case "intransit" -> STATUS_IN_TRANSIT;
            case "delivered" -> STATUS_DELIVERED;
            case "cancelled" -> STATUS_CANCELLED;
            default -> STATUS_PREPARING;
        };
    }

    private void recordEvent(
            final DeliveryPackage deliveryPackage,
            final String status,
            final String note,
            final DeliveryPerson deliveryPerson) {
        final DeliveryEvent event = new DeliveryEvent();
        event.setDeliveryPackage(deliveryPackage);
        event.setStatus(status);
        event.setNote(note);
        event.setDeliveryPerson(deliveryPerson);
        event.setCreatedAt(OffsetDateTime.now());
        deliveryEventRepository.save(event);
    }

    private void synchronizeOrderAfterStatus(
            final DeliveryPackage deliveryPackage,
            final String status) {
        if (STATUS_DELIVERED.equals(status)) {
            final List<OrderItem> items = orderItemRepository.findAllByDeliveryPackage(deliveryPackage);
            items.forEach(item -> item.setFulfillmentStatus(STATUS_DELIVERED));
            orderItemRepository.saveAll(items);
        }

        final Order order = deliveryPackage.getOrder();
        final List<DeliveryPackage> packages = deliveryPackageRepository.findAllByOrder(order);
        if (!packages.isEmpty() && packages.stream().allMatch(item -> STATUS_DELIVERED.equals(item.getStatus()))) {
            order.setOrderStatus(STATUS_DELIVERED);
            orderRepository.save(order);
        }
    }

    private DeliveryPackageDTO mapToDTO(final DeliveryPackage deliveryPackage) {
        final Order order = deliveryPackage.getOrder();
        final AppUser buyer = order == null ? null : order.getUser();
        final Merchant merchant = deliveryPackage.getMerchant();
        final DeliveryPerson deliveryPerson = deliveryPackage.getDeliveryPerson();
        final AppUser deliveryUser = deliveryPerson == null ? null : deliveryPerson.getUser();
        final List<OrderItemViewDTO> items = orderItemRepository.findAllByDeliveryPackage(deliveryPackage).stream()
                .map(this::mapItemToView)
                .toList();
        final List<DeliveryEventDTO> events = deliveryEventRepository
                .findAllByDeliveryPackageOrderByCreatedAtAsc(deliveryPackage).stream()
                .map(this::mapEventToDTO)
                .toList();

        return new DeliveryPackageDTO(
                deliveryPackage.getDeliveryPackageId(),
                order == null ? null : order.getOrderId(),
                merchant == null ? null : merchant.getMerchantId(),
                merchant == null ? null : merchant.getShopName(),
                deliveryPackage.getStatus(),
                deliveryPackage.getCreatedAt(),
                deliveryPackage.getUpdatedAt(),
                deliveryPackage.getAssignedAt(),
                deliveryPackage.getDeliveredAt(),
                deliveryPerson == null ? null : deliveryPerson.getDeliveryPersonId(),
                formatUserName(deliveryUser),
                deliveryUser == null ? null : deliveryUser.getPhoneNumber(),
                order == null ? null : order.getShippingAddress(),
                buyer == null ? null : buyer.getUserId(),
                formatUserName(buyer),
                items,
                events
        );
    }

    private OrderItemViewDTO mapItemToView(final OrderItem orderItem) {
        final Product product = orderItem.getProduct();
        final Merchant merchant = product == null ? null : product.getMerchant();
        return new OrderItemViewDTO(
                orderItem.getOrderDetailId(),
                product == null ? null : product.getProductId(),
                product == null ? null : product.getProductName(),
                orderItem.getCartQuantity(),
                orderItem.getPrice(),
                product == null ? null : product.getProductImageUrl(),
                merchant == null ? null : merchant.getMerchantId(),
                merchant == null ? null : merchant.getShopName(),
                orderItem.getFulfillmentStatus()
        );
    }

    private DeliveryEventDTO mapEventToDTO(final DeliveryEvent event) {
        final DeliveryPerson deliveryPerson = event.getDeliveryPerson();
        final AppUser deliveryUser = deliveryPerson == null ? null : deliveryPerson.getUser();
        return new DeliveryEventDTO(
                event.getDeliveryEventId(),
                event.getStatus(),
                event.getNote(),
                event.getCreatedAt(),
                deliveryPerson == null ? null : deliveryPerson.getDeliveryPersonId(),
                formatUserName(deliveryUser)
        );
    }

    private String formatUserName(final AppUser user) {
        if (user == null) return null;
        final String fullName = ((user.getFirstName() == null ? "" : user.getFirstName()) + " "
                + (user.getLastName() == null ? "" : user.getLastName())).trim();
        return fullName.isBlank() ? user.getEmail() : fullName;
    }

}
