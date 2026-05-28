package ru.kroblus.my_mall.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import ru.kroblus.my_mall.entity.Merchant;
import ru.kroblus.my_mall.entity.AppUser;


public interface MerchantRepository extends JpaRepository<Merchant, Integer> {

    Merchant findFirstByUser(AppUser users);

}
