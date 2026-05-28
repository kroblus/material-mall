package ru.kroblus.my_mall.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import ru.kroblus.my_mall.entity.AppUser;
import ru.kroblus.my_mall.entity.Product;
import ru.kroblus.my_mall.entity.ProductFavorite;

public interface ProductFavoriteRepository extends JpaRepository<ProductFavorite, Integer> {

    List<ProductFavorite> findAllByUserOrderByCreatedAtDesc(AppUser user);

    ProductFavorite findFirstByUserAndProduct(AppUser user, Product product);

    void deleteByUserAndProduct(AppUser user, Product product);

    void deleteAllByUser(AppUser user);

    ProductFavorite findFirstByProduct(Product product);

}
