package ru.kroblus.my_mall.repository;

import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import ru.kroblus.my_mall.entity.MerchantOrderGroup;
import ru.kroblus.my_mall.entity.MerchantRefundRecord;

public interface MerchantRefundRecordRepository extends JpaRepository<MerchantRefundRecord, Integer> {

    MerchantRefundRecord findFirstByMerchantOrderGroup(MerchantOrderGroup merchantOrderGroup);

    List<MerchantRefundRecord> findAllByOrderByCreatedAtDesc();

    List<MerchantRefundRecord> findTop100ByStatusInOrderByUpdatedAtAsc(Collection<String> statuses);
}
