package ru.kroblus.my_mall.service.commerce;

import ru.kroblus.my_mall.service.notification.NotificationService;
import java.time.OffsetDateTime;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import ru.kroblus.my_mall.entity.CartItem;
import ru.kroblus.my_mall.entity.InventoryReservation;
import ru.kroblus.my_mall.entity.PaymentAttempt;
import ru.kroblus.my_mall.entity.Product;
import ru.kroblus.my_mall.exception.NotFoundException;
import ru.kroblus.my_mall.repository.InventoryReservationRepository;
import ru.kroblus.my_mall.repository.ProductRepository;

@Service
public class InventoryReservationService {

    public static final String STATUS_RESERVED = "RESERVED";
    public static final String STATUS_CONSUMED = "CONSUMED";
    public static final String STATUS_RELEASED = "RELEASED";

    private final InventoryReservationRepository reservationRepository;
    private final ProductRepository productRepository;
    private final NotificationService notificationService;

    public InventoryReservationService(final InventoryReservationRepository reservationRepository,
            final ProductRepository productRepository,
            final NotificationService notificationService) {
        this.reservationRepository = reservationRepository;
        this.productRepository = productRepository;
        this.notificationService = notificationService;
    }

    @Transactional
    public void reserve(final PaymentAttempt paymentAttempt, final List<CartItem> cartItems) {
        final Map<Integer, Integer> quantities = new LinkedHashMap<>();
        cartItems.forEach(item -> quantities.merge(
                item.getProduct().getProductId(), item.getQuantity(), Integer::sum));

        quantities.entrySet().stream()
                .sorted(Map.Entry.comparingByKey())
                .forEach(entry -> {
                    final Product product = lockProduct(entry.getKey());
                    if (entry.getValue() > availableStock(product)) {
                        throw new ResponseStatusException(
                                HttpStatus.CONFLICT,
                                product.getProductName() + " has insufficient available stock"
                        );
                    }
                    final InventoryReservation reservation = new InventoryReservation();
                    reservation.setPaymentAttempt(paymentAttempt);
                    reservation.setProduct(product);
                    reservation.setQuantity(entry.getValue());
                    reservation.setStatus(STATUS_RESERVED);
                    reservation.setCreatedAt(OffsetDateTime.now());
                    reservation.setExpiresAt(paymentAttempt.getExpiresAt());
                    reservationRepository.save(reservation);
                });
    }

    @Transactional(readOnly = true)
    public int availableStock(final Product product) {
        final int stock = product.getStockQuantity() == null ? 0 : product.getStockQuantity();
        final Integer reserved = reservationRepository.sumReservedQuantity(product);
        return stock - (reserved == null ? 0 : reserved);
    }

    @Transactional
    public void consume(final PaymentAttempt paymentAttempt) {
        reservationRepository.findAllByPaymentAttemptAndStatus(paymentAttempt, STATUS_RESERVED)
                .stream()
                .sorted(Comparator.comparing(reservation -> reservation.getProduct().getProductId()))
                .forEach(reservation -> {
                    final Product product = lockProduct(reservation.getProduct().getProductId());
                    if (product.getStockQuantity() < reservation.getQuantity()) {
                        throw new ResponseStatusException(
                                HttpStatus.CONFLICT,
                                product.getProductName() + " has insufficient stock"
                        );
                    }
                    product.setStockQuantity(product.getStockQuantity() - reservation.getQuantity());
                    product.setSales((product.getSales() == null ? 0 : product.getSales())
                            + reservation.getQuantity());
                    notificationService.notifyLowStockIfNeeded(product);
                    productRepository.save(product);
                    reservation.setStatus(STATUS_CONSUMED);
                    reservationRepository.save(reservation);
                });
    }

    @Transactional
    public int release(final PaymentAttempt paymentAttempt) {
        final OffsetDateTime now = OffsetDateTime.now();
        final List<InventoryReservation> reservations = reservationRepository
                .findAllByPaymentAttemptAndStatus(paymentAttempt, STATUS_RESERVED);
        reservations.forEach(reservation -> {
            reservation.setStatus(STATUS_RELEASED);
            reservation.setReleasedAt(now);
        });
        reservationRepository.saveAll(reservations);
        return reservations.size();
    }

    private Product lockProduct(final Integer productId) {
        return productRepository.findByIdForUpdate(productId).orElseThrow(NotFoundException::new);
    }
}
