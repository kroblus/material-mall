package ru.kroblus.my_mall.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import ru.kroblus.my_mall.entity.DeliveryPackage;
import ru.kroblus.my_mall.entity.DeliveryPerson;
import ru.kroblus.my_mall.entity.Order;


public interface DeliveryPackageRepository extends JpaRepository<DeliveryPackage, Integer> {

    DeliveryPackage findFirstByDeliveryPerson(DeliveryPerson deliveryPerson);

    List<DeliveryPackage> findAllByOrder(Order order);

    @Query("""
            select count(deliveryPackage)
            from DeliveryPackage deliveryPackage
            where deliveryPackage.deliveryPerson = :deliveryPerson
              and lower(coalesce(deliveryPackage.status, '')) not in ('delivered', 'cancelled')
            """)
    long countActivePackages(@Param("deliveryPerson") DeliveryPerson deliveryPerson);

}
