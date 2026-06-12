package ru.kroblus.my_mall.repository;

import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import ru.kroblus.my_mall.entity.MerchantOrderGroup;
import ru.kroblus.my_mall.entity.ProfitSharingRecord;

public interface ProfitSharingRecordRepository extends JpaRepository<ProfitSharingRecord, Integer> {

    ProfitSharingRecord findFirstByMerchantOrderGroup(MerchantOrderGroup merchantOrderGroup);

    List<ProfitSharingRecord> findTop100ByStatusInOrderByUpdatedAtAsc(Collection<String> statuses);
}
