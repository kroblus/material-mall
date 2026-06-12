package ru.kroblus.my_mall.service.payment;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

@Component
@ConditionalOnProperty(prefix = "app.wechat-pay", name = "enabled", havingValue = "false", matchIfMissing = true)
public class UnavailableWechatPaymentNotificationVerifier implements WechatPaymentNotificationVerifier {

    @Override
    public VerifiedWechatPaymentNotification verify(
            final String timestamp,
            final String nonce,
            final String signature,
            final String serial,
            final String rawBody) {
        throw new ResponseStatusException(
                HttpStatus.SERVICE_UNAVAILABLE,
                "WeChat Pay notification verifier is not configured"
        );
    }
}
