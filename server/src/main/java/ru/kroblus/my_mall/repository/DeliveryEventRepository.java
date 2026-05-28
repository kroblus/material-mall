package ru.kroblus.my_mall.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import ru.kroblus.my_mall.entity.DeliveryEvent;
import ru.kroblus.my_mall.entity.DeliveryPackage;


public interface DeliveryEventRepository extends JpaRepository<DeliveryEvent, Integer> {

    List<DeliveryEvent> findAllByDeliveryPackageOrderByCreatedAtAsc(DeliveryPackage deliveryPackage);

}
