package ru.kroblus.my_mall.service.payment;

public record WechatSubOrderTransaction(
        String subMerchantId,
        String providerTransactionId) {
}
