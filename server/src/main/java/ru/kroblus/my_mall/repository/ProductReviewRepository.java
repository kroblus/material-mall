package ru.kroblus.my_mall.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import ru.kroblus.my_mall.entity.Product;
import ru.kroblus.my_mall.entity.ProductReview;
import ru.kroblus.my_mall.entity.AppUser;


public interface ProductReviewRepository extends JpaRepository<ProductReview, Integer> {

    ProductReview findFirstByProduct(Product products);

    ProductReview findFirstByUser(AppUser users);

    ProductReview findFirstByProductAndUser(Product product, AppUser user);

    List<ProductReview> findAllByProductOrderByReviewDateDesc(Product product);

}
