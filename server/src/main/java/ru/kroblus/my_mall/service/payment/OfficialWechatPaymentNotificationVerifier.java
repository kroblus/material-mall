package ru.kroblus.my_mall.service.payment;

import com.wechat.pay.java.core.exception.MalformedMessageException;
import com.wechat.pay.java.core.exception.ValidationException;
import com.wechat.pay.java.core.notification.NotificationParser;
import com.wechat.pay.java.core.notification.RequestParam;
import java.util.Map;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

@Component
@ConditionalOnProperty(prefix = "app.wechat-pay", name = "enabled", havingValue = "true")
public class OfficialWechatPaymentNotificationVerifier implements WechatPaymentNotificationVerifier {

    private final NotificationParser notificationParser;

    public OfficialWechatPaymentNotificationVerifier(final NotificationParser notificationParser) {
        this.notificationParser = notificationParser;
    }

    @Override
    public VerifiedWechatPaymentNotification verify(
            final String timestamp,
            final String nonce,
            final String signature,
            final String serial,
            final String rawBody) {
        try {
            final RequestParam requestParam = new RequestParam.Builder()
                    .timestamp(timestamp)
                    .nonce(nonce)
                    .signature(signature)
                    .serialNumber(serial)
                    .body(rawBody)
                    .build();
            final Map<?, ?> transaction = notificationParser.parse(requestParam, Map.class);
            final WechatCombinedPaymentStatus paymentStatus =
                    WechatCombinedPaymentSupport.paymentStatus(transaction);
            return new VerifiedWechatPaymentNotification(
                    WechatCombinedPaymentSupport.requiredString(transaction, "combine_out_trade_no"),
                    paymentStatus.providerTransactionId(),
                    paymentStatus.tradeState(),
                    paymentStatus.subOrderTransactions()
            );
        } catch (ValidationException exception) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "invalid WeChat Pay notification signature");
        } catch (MalformedMessageException | IllegalArgumentException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "invalid WeChat Pay notification");
        }
    }

}
