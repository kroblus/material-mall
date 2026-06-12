package ru.kroblus.my_mall.api.settlement;

import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import ru.kroblus.my_mall.dto.response.MerchantSettlementDTO;
import ru.kroblus.my_mall.service.settlement.MerchantSettlementService;

@RestController
@RequestMapping("/api/admin/settlements")
@PreAuthorize("hasRole('ADMIN')")
public class AdminSettlementApi {

    private final MerchantSettlementService merchantSettlementService;

    public AdminSettlementApi(final MerchantSettlementService merchantSettlementService) {
        this.merchantSettlementService = merchantSettlementService;
    }

    @GetMapping
    public ResponseEntity<List<MerchantSettlementDTO>> getSettlements() {
        return ResponseEntity.ok(merchantSettlementService.findAllForAdmin());
    }

    @PostMapping("/{merchantOrderGroupId}/jobs/{jobType}/retry")
    public ResponseEntity<MerchantSettlementDTO> retrySettlementJob(
            @PathVariable final Integer merchantOrderGroupId,
            @PathVariable final String jobType) {
        return ResponseEntity.ok(merchantSettlementService.retryManualReviewJob(merchantOrderGroupId, jobType));
    }
}
