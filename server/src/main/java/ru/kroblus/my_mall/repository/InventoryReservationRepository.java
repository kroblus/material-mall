package ru.kroblus.my_mall.repository;

import java.time.OffsetDateTime;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import ru.kroblus.my_mall.entity.InventoryReservation;
import ru.kroblus.my_mall.entity.PaymentAttempt;
import ru.kroblus.my_mall.entity.Product;

public interface InventoryReservationRepository extends JpaRepository<InventoryReservation, Integer> {

    @Query("""
            select coalesce(sum(reservation.quantity), 0)
            from InventoryReservation reservation
            where reservation.product = :product and reservation.status = 'RESERVED'
            """)
    Integer sumReservedQuantity(@Param("product") Product product);

    List<InventoryReservation> findAllByPaymentAttemptAndStatus(PaymentAttempt paymentAttempt, String status);

    List<InventoryReservation> findAllByStatusAndExpiresAtBefore(String status, OffsetDateTime expiresAt);
}
