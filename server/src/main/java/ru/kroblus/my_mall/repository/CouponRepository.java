package ru.kroblus.my_mall.repository;

import java.util.List;
import java.util.Optional;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import ru.kroblus.my_mall.entity.Coupon;
import ru.kroblus.my_mall.entity.Merchant;

public interface CouponRepository extends JpaRepository<Coupon, Integer> {

    List<Coupon> findAllByMerchantOrderByCouponIdDesc(Merchant merchant);

    List<Coupon> findAllByScopeOrderByCouponIdDesc(String scope);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select coupon from Coupon coupon where coupon.couponId = :couponId")
    Optional<Coupon> findByIdForUpdate(@Param("couponId") Integer couponId);
}
