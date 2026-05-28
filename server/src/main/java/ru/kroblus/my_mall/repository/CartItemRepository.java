package ru.kroblus.my_mall.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import ru.kroblus.my_mall.entity.CartItem;
import ru.kroblus.my_mall.entity.Cart;
import ru.kroblus.my_mall.entity.Product;
import java.util.List;


public interface CartItemRepository extends JpaRepository<CartItem, Integer> {

    CartItem findFirstByCart(Cart carts);

    CartItem findFirstByProduct(Product products);
    List<CartItem> findAllByCart(Cart carts);
    CartItem findFirstByCartAndProduct(Cart carts, Product products);

}
