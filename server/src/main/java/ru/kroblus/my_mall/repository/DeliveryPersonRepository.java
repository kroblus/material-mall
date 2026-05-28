package ru.kroblus.my_mall.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import ru.kroblus.my_mall.entity.AppUser;
import ru.kroblus.my_mall.entity.DeliveryPerson;


public interface DeliveryPersonRepository extends JpaRepository<DeliveryPerson, Integer> {

    DeliveryPerson findFirstByUser(AppUser user);

    List<DeliveryPerson> findAllByActiveTrueOrderByDeliveryPersonId();

}
