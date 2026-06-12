package ru.kroblus.my_mall.service.refund;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class MerchantRefundJob {

    private final MerchantRefundService refundService;

    public MerchantRefundJob(final MerchantRefundService refundService) {
        this.refundService = refundService;
    }

    @Scheduled(cron = "${app.payment.refund-cron:0 * * * * *}")
    public void reconcilePendingRecords() {
        refundService.reconcilePendingRecords();
    }
}
