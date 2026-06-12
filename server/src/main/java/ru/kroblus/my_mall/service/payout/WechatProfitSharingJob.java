package ru.kroblus.my_mall.service.payout;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class WechatProfitSharingJob {

    private final WechatProfitSharingService profitSharingService;

    public WechatProfitSharingJob(final WechatProfitSharingService profitSharingService) {
        this.profitSharingService = profitSharingService;
    }

    @Scheduled(cron = "${app.payment.profit-sharing-cron:*/30 * * * * *}")
    public void reconcilePendingRecords() {
        profitSharingService.reconcilePendingRecords();
    }
}
