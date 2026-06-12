package ru.kroblus.my_mall.repository;

import jakarta.persistence.LockModeType;
import java.util.Optional;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.jpa.repository.JpaRepository;
import ru.kroblus.my_mall.entity.Category;
import ru.kroblus.my_mall.entity.Merchant;
import ru.kroblus.my_mall.entity.Product;


public interface ProductRepository extends JpaRepository<Product, Integer> {

    Product findFirstByCategory(Category category);

    Product findFirstByMerchant(Merchant merchant);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select product from Product product where product.productId = :productId")
    Optional<Product> findByIdForUpdate(@Param("productId") Integer productId);

}
