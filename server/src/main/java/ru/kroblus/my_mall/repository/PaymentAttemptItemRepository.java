package ru.kroblus.my_mall.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import ru.kroblus.my_mall.entity.PaymentAttempt;
import ru.kroblus.my_mall.entity.PaymentAttemptItem;

public interface PaymentAttemptItemRepository extends JpaRepository<PaymentAttemptItem, Integer> {

    List<PaymentAttemptItem> findAllByPaymentAttemptOrderByPaymentAttemptItemId(PaymentAttempt paymentAttempt);
}
