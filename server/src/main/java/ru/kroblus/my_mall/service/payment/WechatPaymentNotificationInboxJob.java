package ru.kroblus.my_mall.service.payment;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class WechatPaymentNotificationInboxJob {

    private final WechatPaymentNotificationInboxService notificationInboxService;

    public WechatPaymentNotificationInboxJob(
            final WechatPaymentNotificationInboxService notificationInboxService) {
        this.notificationInboxService = notificationInboxService;
    }

    @Scheduled(cron = "${app.payment.notification-processing-cron:*/5 * * * * *}")
    public void processPendingNotifications() {
        notificationInboxService.processPending();
    }
}
