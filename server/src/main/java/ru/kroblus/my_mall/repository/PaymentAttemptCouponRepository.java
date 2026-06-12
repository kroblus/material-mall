package ru.kroblus.my_mall.repository;

import jakarta.persistence.LockModeType;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import ru.kroblus.my_mall.entity.PaymentAttempt;
import ru.kroblus.my_mall.entity.PaymentAttemptCoupon;

public interface PaymentAttemptCouponRepository extends JpaRepository<PaymentAttemptCoupon, Integer> {

    List<PaymentAttemptCoupon> findAllByPaymentAttemptOrderByPaymentAttemptCouponId(PaymentAttempt paymentAttempt);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            select attemptCoupon
            from PaymentAttemptCoupon attemptCoupon
            where attemptCoupon.paymentAttempt = :paymentAttempt
              and attemptCoupon.status = :status
            order by attemptCoupon.paymentAttemptCouponId
            """)
    List<PaymentAttemptCoupon> findAllByPaymentAttemptAndStatusForUpdate(
            @Param("paymentAttempt") PaymentAttempt paymentAttempt,
            @Param("status") String status);

}
