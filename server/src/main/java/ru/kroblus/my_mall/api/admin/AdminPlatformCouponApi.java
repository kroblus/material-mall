package ru.kroblus.my_mall.api.admin;

import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import ru.kroblus.my_mall.dto.CouponDTO;
import ru.kroblus.my_mall.service.commerce.CouponService;

@RestController
@RequestMapping(value = "/api/admin/platform-coupons", produces = MediaType.APPLICATION_JSON_VALUE)
@PreAuthorize("hasRole('ADMIN')")
public class AdminPlatformCouponApi {

    private final CouponService couponService;

    public AdminPlatformCouponApi(final CouponService couponService) {
        this.couponService = couponService;
    }

    @GetMapping
    public ResponseEntity<List<CouponDTO>> getCoupons() {
        return ResponseEntity.ok(couponService.findPlatformCoupons());
    }

    @PostMapping
    public ResponseEntity<Integer> createCoupon(@RequestBody final CouponDTO request) {
        return new ResponseEntity<>(couponService.createPlatformCoupon(request), HttpStatus.CREATED);
    }

    @PutMapping("/{couponId}")
    public ResponseEntity<Integer> updateCoupon(
            @PathVariable final Integer couponId,
            @RequestBody final CouponDTO request) {
        return ResponseEntity.ok(couponService.updatePlatformCoupon(couponId, request));
    }
}
