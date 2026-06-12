package ru.kroblus.my_mall.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import ru.kroblus.my_mall.entity.MerchantOrderGroup;
import ru.kroblus.my_mall.entity.PlatformSubsidyRecord;

public interface PlatformSubsidyRecordRepository extends JpaRepository<PlatformSubsidyRecord, Integer> {

    PlatformSubsidyRecord findFirstByMerchantOrderGroup(MerchantOrderGroup merchantOrderGroup);

    List<PlatformSubsidyRecord> findTop100ByStatusOrderByUpdatedAtAsc(String status);
}
