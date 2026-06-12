package ru.kroblus.my_mall.service.payment;

public interface WechatPaymentNotificationVerifier {

    VerifiedWechatPaymentNotification verify(
            String timestamp,
            String nonce,
            String signature,
            String serial,
            String rawBody);
}
