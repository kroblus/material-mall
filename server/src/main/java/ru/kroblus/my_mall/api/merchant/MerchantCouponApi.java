package ru.kroblus.my_mall.api.merchant;

import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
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
@RequestMapping(value = "/api/merchant/coupons", produces = MediaType.APPLICATION_JSON_VALUE)
@PreAuthorize("hasRole('MERCHANT')")
public class MerchantCouponApi {

    private final CouponService couponService;

    public MerchantCouponApi(final CouponService couponService) {
        this.couponService = couponService;
    }

    @GetMapping
    public ResponseEntity<List<CouponDTO>> getCoupons(final Authentication authentication) {
        return ResponseEntity.ok(couponService.findMerchantCoupons(authentication.getName()));
    }

    @PostMapping
    public ResponseEntity<Integer> createCoupon(
            @RequestBody final CouponDTO request,
            final Authentication authentication) {
        return new ResponseEntity<>(
                couponService.createMerchantCoupon(authentication.getName(), request),
                HttpStatus.CREATED
        );
    }

    @PutMapping("/{couponId}")
    public ResponseEntity<Integer> updateCoupon(
            @PathVariable final Integer couponId,
            @RequestBody final CouponDTO request,
            final Authentication authentication) {
        return ResponseEntity.ok(
                couponService.updateMerchantCoupon(authentication.getName(), couponId, request)
        );
    }
}
