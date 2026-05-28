package ru.kroblus.my_mall.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import ru.kroblus.my_mall.entity.AppUser;
import ru.kroblus.my_mall.entity.Product;
import ru.kroblus.my_mall.entity.ProductHistory;

public interface ProductHistoryRepository extends JpaRepository<ProductHistory, Integer> {

    List<ProductHistory> findAllByUserOrderByViewedAtDesc(AppUser user);

    ProductHistory findFirstByUserAndProduct(AppUser user, Product product);

    void deleteByUserAndProduct(AppUser user, Product product);

    void deleteAllByUser(AppUser user);

    ProductHistory findFirstByProduct(Product product);

}
