package ru.kroblus.my_mall.api.refund;

import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import ru.kroblus.my_mall.dto.request.MerchantRefundRequest;
import ru.kroblus.my_mall.dto.response.AdminPayoutMaintenanceResultDTO;
import ru.kroblus.my_mall.dto.response.MerchantRefundDTO;
import ru.kroblus.my_mall.service.payout.AdminPayoutMaintenanceService;
import ru.kroblus.my_mall.service.refund.MerchantRefundService;

@RestController
@RequestMapping("/api/admin/refunds")
@PreAuthorize("hasRole('ADMIN')")
public class AdminMerchantRefundApi {

    private final MerchantRefundService refundService;
    private final AdminPayoutMaintenanceService payoutMaintenanceService;

    public AdminMerchantRefundApi(
            final MerchantRefundService refundService,
            final AdminPayoutMaintenanceService payoutMaintenanceService) {
        this.refundService = refundService;
        this.payoutMaintenanceService = payoutMaintenanceService;
    }

    @GetMapping
    public ResponseEntity<List<MerchantRefundDTO>> getRefunds() {
        return ResponseEntity.ok(refundService.findAll());
    }

    @PostMapping("/merchant-groups/{merchantOrderGroupId}")
    public ResponseEntity<MerchantRefundDTO> refundMerchantGroup(
            @PathVariable final Integer merchantOrderGroupId,
            @RequestBody(required = false) final MerchantRefundRequest request) {
        return ResponseEntity.ok(refundService.createFullGroupRefund(
                merchantOrderGroupId,
                request == null ? null : request.getReason()
        ));
    }

    @PostMapping("/{merchantRefundRecordId}/retry")
    public ResponseEntity<MerchantRefundDTO> retryRefund(
            @PathVariable final Integer merchantRefundRecordId) {
        return ResponseEntity.ok(refundService.retryManualReviewRefund(merchantRefundRecordId));
    }

    @PostMapping("/maintenance/reconcile")
    public ResponseEntity<AdminPayoutMaintenanceResultDTO> runManualPayoutMaintenance() {
        return ResponseEntity.ok(payoutMaintenanceService.runManualPayoutMaintenance());
    }
}
