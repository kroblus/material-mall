package ru.kroblus.my_mall.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import ru.kroblus.my_mall.entity.Merchant;
import ru.kroblus.my_mall.entity.MerchantOrderGroup;

public interface MerchantOrderGroupRepository extends JpaRepository<MerchantOrderGroup, Integer> {

    List<MerchantOrderGroup> findAllByMerchantOrderByMerchantOrderGroupIdDesc(Merchant merchant);

    List<MerchantOrderGroup> findAllByOrderByMerchantOrderGroupIdDesc();
}
