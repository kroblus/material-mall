package ru.kroblus.my_mall.service.commerce;

import ru.kroblus.my_mall.service.notification.NotificationService;
import ru.kroblus.my_mall.service.payment.WechatPaymentService;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.server.ResponseStatusException;
import ru.kroblus.my_mall.entity.CartItem;
import ru.kroblus.my_mall.entity.InventoryReservation;
import ru.kroblus.my_mall.entity.PaymentAttempt;
import ru.kroblus.my_mall.entity.Product;
import ru.kroblus.my_mall.repository.InventoryReservationRepository;
import ru.kroblus.my_mall.repository.ProductRepository;

@ExtendWith(MockitoExtension.class)
class InventoryReservationServiceTest {

    @Mock private InventoryReservationRepository reservationRepository;
    @Mock private ProductRepository productRepository;
    @Mock private NotificationService notificationService;

    @InjectMocks private InventoryReservationService reservationService;

    @Test
    void reserveRejectsQuantityBeyondAvailableStock() {
        final Product product = product(1, 10);
        when(productRepository.findByIdForUpdate(1)).thenReturn(Optional.of(product));
        when(reservationRepository.sumReservedQuantity(product)).thenReturn(4);

        assertThatThrownBy(() -> reservationService.reserve(
                paymentAttempt(), List.of(cartItem(product, 7))))
                .isInstanceOf(ResponseStatusException.class);
    }

    @Test
    void reservePersistsAvailableQuantityUntilAttemptExpiry() {
        final Product product = product(1, 10);
        final PaymentAttempt paymentAttempt = paymentAttempt();
        when(productRepository.findByIdForUpdate(1)).thenReturn(Optional.of(product));
        when(reservationRepository.sumReservedQuantity(product)).thenReturn(4);

        reservationService.reserve(paymentAttempt, List.of(cartItem(product, 6)));

        final ArgumentCaptor<InventoryReservation> captor = ArgumentCaptor.forClass(InventoryReservation.class);
        verify(reservationRepository).save(captor.capture());
        assertThat(captor.getValue().getQuantity()).isEqualTo(6);
        assertThat(captor.getValue().getStatus()).isEqualTo(InventoryReservationService.STATUS_RESERVED);
        assertThat(captor.getValue().getExpiresAt()).isEqualTo(paymentAttempt.getExpiresAt());
    }

    @Test
    void paidPaymentAttemptConsumesReservationsAndChecksLowStock() {
        final Product product = product(1, 5);
        final InventoryReservation reservation = new InventoryReservation();
        reservation.setProduct(product);
        reservation.setQuantity(3);
        reservation.setStatus(InventoryReservationService.STATUS_RESERVED);
        final PaymentAttempt paymentAttempt = paymentAttempt();
        when(reservationRepository.findAllByPaymentAttemptAndStatus(
                paymentAttempt,
                InventoryReservationService.STATUS_RESERVED
        )).thenReturn(List.of(reservation));
        when(productRepository.findByIdForUpdate(1)).thenReturn(Optional.of(product));

        reservationService.consume(paymentAttempt);

        assertThat(product.getStockQuantity()).isEqualTo(2);
        assertThat(product.getSales()).isEqualTo(3);
        assertThat(reservation.getStatus()).isEqualTo(InventoryReservationService.STATUS_CONSUMED);
        verify(notificationService).notifyLowStockIfNeeded(product);
        verify(productRepository).save(product);
        verify(reservationRepository).save(reservation);
    }

    @Test
    void closedPaymentAttemptReleasesItsReservations() {
        final InventoryReservation reservation = new InventoryReservation();
        reservation.setStatus(InventoryReservationService.STATUS_RESERVED);
        final PaymentAttempt paymentAttempt = paymentAttempt();
        paymentAttempt.setStatus(WechatPaymentService.STATUS_PENDING);
        when(reservationRepository.findAllByPaymentAttemptAndStatus(
                paymentAttempt,
                InventoryReservationService.STATUS_RESERVED
        )).thenReturn(List.of(reservation));

        assertThat(reservationService.release(paymentAttempt)).isEqualTo(1);
        assertThat(reservation.getStatus()).isEqualTo(InventoryReservationService.STATUS_RELEASED);
        assertThat(reservation.getReleasedAt()).isNotNull();
    }

    private Product product(final Integer id, final Integer stock) {
        final Product product = new Product();
        product.setProductId(id);
        product.setProductName("Stone cup");
        product.setStockQuantity(stock);
        return product;
    }

    private CartItem cartItem(final Product product, final Integer quantity) {
        final CartItem item = new CartItem();
        item.setProduct(product);
        item.setQuantity(quantity);
        return item;
    }

    private PaymentAttempt paymentAttempt() {
        final PaymentAttempt paymentAttempt = new PaymentAttempt();
        paymentAttempt.setExpiresAt(OffsetDateTime.now().plusMinutes(15));
        return paymentAttempt;
    }
}
