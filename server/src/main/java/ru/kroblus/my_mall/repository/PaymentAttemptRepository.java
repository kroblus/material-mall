package ru.kroblus.my_mall.repository;

import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import ru.kroblus.my_mall.entity.AppUser;
import ru.kroblus.my_mall.entity.Order;
import ru.kroblus.my_mall.entity.PaymentAttempt;

public interface PaymentAttemptRepository extends JpaRepository<PaymentAttempt, Integer> {

    PaymentAttempt findFirstByPaymentReferenceAndUser(String paymentReference, AppUser user);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            select attempt
            from PaymentAttempt attempt
            where attempt.paymentReference = :paymentReference
            """)
    Optional<PaymentAttempt> findByPaymentReferenceForUpdate(@Param("paymentReference") String paymentReference);

    PaymentAttempt findFirstByProviderTransactionId(String providerTransactionId);

    PaymentAttempt findFirstByOrder(Order order);

    List<PaymentAttempt> findTop100ByStatusOrderByCreatedAtAsc(String status);

    List<PaymentAttempt> findTop100ByOrderByCreatedAtDesc();
}
