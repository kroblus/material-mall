package ru.kroblus.my_mall.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import ru.kroblus.my_mall.entity.AppUser;
import ru.kroblus.my_mall.entity.Coupon;
import ru.kroblus.my_mall.entity.CouponRedemption;

public interface CouponRedemptionRepository extends JpaRepository<CouponRedemption, Integer> {

    long countByCouponAndUser(Coupon coupon, AppUser user);
}
