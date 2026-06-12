package ru.kroblus.my_mall.api.payment;

import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import ru.kroblus.my_mall.dto.MerchantDTO;
import ru.kroblus.my_mall.service.merchant.MerchantService;

@RestController
@RequestMapping(value = "/api/merchant/payment-onboarding", produces = MediaType.APPLICATION_JSON_VALUE)
@PreAuthorize("hasRole('MERCHANT')")
public class MerchantPaymentOnboardingApi {

    private final MerchantService merchantService;

    public MerchantPaymentOnboardingApi(final MerchantService merchantService) {
        this.merchantService = merchantService;
    }

    @GetMapping
    public ResponseEntity<MerchantDTO> getPaymentOnboarding(final Authentication authentication) {
        return ResponseEntity.ok(merchantService.getByEmail(authentication.getName()));
    }
}
