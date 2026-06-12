package ru.kroblus.my_mall.repository;

import java.time.OffsetDateTime;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import ru.kroblus.my_mall.entity.DeliveryLocationPoint;
import ru.kroblus.my_mall.entity.DeliveryPerson;


public interface DeliveryLocationPointRepository extends JpaRepository<DeliveryLocationPoint, Integer> {

    List<DeliveryLocationPoint> findAllByDeliveryPersonAndRecordedAtBetweenOrderByRecordedAtAsc(
            DeliveryPerson deliveryPerson,
            OffsetDateTime from,
            OffsetDateTime to);

    @Modifying
    @Query("""
            delete from DeliveryLocationPoint locationPoint
            where locationPoint.recordedAt < :cutoff
              and exists (
                select deliveryPackage.deliveryPackageId
                from DeliveryPackage deliveryPackage
                where deliveryPackage.deliveryPerson = locationPoint.deliveryPerson
                  and deliveryPackage.deliveredAt is not null
                  and deliveryPackage.deliveredAt < :cutoff
              )
            """)
    int deleteDeliveredCoordinatesBefore(@Param("cutoff") OffsetDateTime cutoff);

}
