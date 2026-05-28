package ru.kroblus.my_mall.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import ru.kroblus.my_mall.entity.Cart;
import ru.kroblus.my_mall.entity.AppUser;


public interface CartRepository extends JpaRepository<Cart, Integer> {

    Cart findFirstByUser(AppUser users);

}
