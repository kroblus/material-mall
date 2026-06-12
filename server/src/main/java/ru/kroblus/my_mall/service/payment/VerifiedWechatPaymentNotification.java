package ru.kroblus.my_mall.service.payment;

import java.util.List;

public record VerifiedWechatPaymentNotification(
        String paymentReference,
        String providerTransactionId,
        String tradeState,
        List<WechatSubOrderTransaction> subOrderTransactions) {

    public boolean isPaid() {
        return "SUCCESS".equalsIgnoreCase(tradeState);
    }
}
