package ru.kroblus.my_mall.service.payment;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class WechatPaymentMaintenanceJob {

    private final WechatPaymentMaintenanceService maintenanceService;

    public WechatPaymentMaintenanceJob(final WechatPaymentMaintenanceService maintenanceService) {
        this.maintenanceService = maintenanceService;
    }

    @Scheduled(cron = "${app.payment.reconciliation-cron:0 * * * * *}")
    public void reconcilePendingPayments() {
        maintenanceService.reconcilePendingPayments();
    }
}
