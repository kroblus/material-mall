package ru.kroblus.my_mall.api.settlement;

import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import ru.kroblus.my_mall.dto.response.MerchantSettlementDTO;
import ru.kroblus.my_mall.service.settlement.MerchantSettlementService;

@RestController
@RequestMapping("/api/merchant/settlements")
@PreAuthorize("hasRole('MERCHANT')")
public class MerchantSettlementApi {

    private final MerchantSettlementService merchantSettlementService;

    public MerchantSettlementApi(final MerchantSettlementService merchantSettlementService) {
        this.merchantSettlementService = merchantSettlementService;
    }

    @GetMapping
    public ResponseEntity<List<MerchantSettlementDTO>> getSettlements(final Authentication authentication) {
        return ResponseEntity.ok(merchantSettlementService.findForMerchant(authentication.getName()));
    }
}
