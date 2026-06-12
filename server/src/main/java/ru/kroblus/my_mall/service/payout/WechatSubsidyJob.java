package ru.kroblus.my_mall.service.payout;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class WechatSubsidyJob {

    private final WechatSubsidyService subsidyService;

    public WechatSubsidyJob(final WechatSubsidyService subsidyService) {
        this.subsidyService = subsidyService;
    }

    @Scheduled(cron = "${app.payment.subsidy-cron:*/15 * * * * *}")
    public void dispatchPendingRecords() {
        subsidyService.dispatchPendingRecords();
    }
}
