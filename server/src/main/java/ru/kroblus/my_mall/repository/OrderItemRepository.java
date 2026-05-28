package ru.kroblus.my_mall.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import ru.kroblus.my_mall.entity.AppUser;
import ru.kroblus.my_mall.entity.DeliveryPackage;
import ru.kroblus.my_mall.entity.OrderItem;
import ru.kroblus.my_mall.entity.Order;
import ru.kroblus.my_mall.entity.Product;
import java.util.List;


public interface OrderItemRepository extends JpaRepository<OrderItem, Integer> {

    OrderItem findFirstByOrder(Order orders);

    OrderItem findFirstByProduct(Product products);
    List<OrderItem> findAllByOrder(Order orders);
    List<OrderItem> findAllByDeliveryPackage(DeliveryPackage deliveryPackage);

    @Query("""
            select count(orderItem) > 0
            from OrderItem orderItem
            where orderItem.product = :product
              and orderItem.order.user = :user
              and lower(coalesce(orderItem.order.orderStatus, '')) <> 'cancelled'
            """)
    boolean existsPurchasedProduct(
            @Param("user") AppUser user,
            @Param("product") Product product);

}
