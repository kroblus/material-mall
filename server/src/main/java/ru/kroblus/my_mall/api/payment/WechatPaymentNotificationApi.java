package ru.kroblus.my_mall.api.payment;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import ru.kroblus.my_mall.service.payment.WechatPaymentNotificationInboxService;

@RestController
@RequestMapping("/api/payments/wechat")
public class WechatPaymentNotificationApi {

    private final WechatPaymentNotificationInboxService notificationInboxService;

    public WechatPaymentNotificationApi(final WechatPaymentNotificationInboxService notificationInboxService) {
        this.notificationInboxService = notificationInboxService;
    }

    @PostMapping("/notify")
    public ResponseEntity<Void> notifyPayment(
            @RequestHeader("Wechatpay-Timestamp") final String timestamp,
            @RequestHeader("Wechatpay-Nonce") final String nonce,
            @RequestHeader("Wechatpay-Signature") final String signature,
            @RequestHeader("Wechatpay-Serial") final String serial,
            @RequestBody final String rawBody) {
        notificationInboxService.acceptVerified(timestamp, nonce, signature, serial, rawBody);
        return ResponseEntity.noContent().build();
    }
}
