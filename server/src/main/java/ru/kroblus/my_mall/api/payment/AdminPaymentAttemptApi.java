package ru.kroblus.my_mall.api.payment;

import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import ru.kroblus.my_mall.dto.response.AdminPaymentAttemptDTO;
import ru.kroblus.my_mall.dto.response.AdminPaymentMaintenanceResultDTO;
import ru.kroblus.my_mall.service.payment.AdminPaymentAttemptService;
import ru.kroblus.my_mall.service.payment.AdminPaymentMaintenanceService;

@RestController
@RequestMapping("/api/admin/payments")
@PreAuthorize("hasRole('ADMIN')")
public class AdminPaymentAttemptApi {

    private final AdminPaymentAttemptService adminPaymentAttemptService;
    private final AdminPaymentMaintenanceService adminPaymentMaintenanceService;

    public AdminPaymentAttemptApi(
            final AdminPaymentAttemptService adminPaymentAttemptService,
            final AdminPaymentMaintenanceService adminPaymentMaintenanceService) {
        this.adminPaymentAttemptService = adminPaymentAttemptService;
        this.adminPaymentMaintenanceService = adminPaymentMaintenanceService;
    }

    @GetMapping
    public List<AdminPaymentAttemptDTO> findRecentForAdmin() {
        return adminPaymentAttemptService.findRecentForAdmin();
    }

    @PostMapping("/maintenance/reconcile")
    public AdminPaymentMaintenanceResultDTO runManualPaymentMaintenance() {
        return adminPaymentMaintenanceService.runManualPaymentMaintenance();
    }
}
