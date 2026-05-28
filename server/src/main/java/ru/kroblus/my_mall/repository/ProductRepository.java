package ru.kroblus.my_mall.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import ru.kroblus.my_mall.entity.Category;
import ru.kroblus.my_mall.entity.Merchant;
import ru.kroblus.my_mall.entity.Product;


public interface ProductRepository extends JpaRepository<Product, Integer> {

    Product findFirstByCategory(Category category);

    Product findFirstByMerchant(Merchant merchant);

}
