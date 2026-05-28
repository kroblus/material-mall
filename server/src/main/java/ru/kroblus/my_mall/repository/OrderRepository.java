package ru.kroblus.my_mall.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import ru.kroblus.my_mall.entity.Order;
import ru.kroblus.my_mall.entity.AppUser;
import java.util.List;


public interface OrderRepository extends JpaRepository<Order, Integer> {

    Order findFirstByUser(AppUser users);
    List<Order> findAllByUserOrderByOrderIdDesc(AppUser users);

}
