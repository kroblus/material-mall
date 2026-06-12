package ru.kroblus.my_mall.api.payment;

import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import ru.kroblus.my_mall.dto.response.PaymentAuditEventDTO;
import ru.kroblus.my_mall.service.payment.PaymentAuditQueryService;

@RestController
@RequestMapping("/api/admin/payment-audits")
@PreAuthorize("hasRole('ADMIN')")
public class AdminPaymentAuditApi {

    private final PaymentAuditQueryService paymentAuditQueryService;

    public AdminPaymentAuditApi(final PaymentAuditQueryService paymentAuditQueryService) {
        this.paymentAuditQueryService = paymentAuditQueryService;
    }

    @GetMapping("/settlements/{merchantOrderGroupId}")
    public List<PaymentAuditEventDTO> findForSettlement(
            @PathVariable final Integer merchantOrderGroupId) {
        return paymentAuditQueryService.findForMerchantOrderGroup(merchantOrderGroupId);
    }

    @GetMapping("/refunds/{merchantRefundRecordId}")
    public List<PaymentAuditEventDTO> findForRefund(
            @PathVariable final Integer merchantRefundRecordId) {
        return paymentAuditQueryService.findForRefund(merchantRefundRecordId);
    }

    @GetMapping("/payments/{paymentReference}")
    public List<PaymentAuditEventDTO> findForPayment(
            @PathVariable final String paymentReference) {
        return paymentAuditQueryService.findForPayment(paymentReference);
    }
}
