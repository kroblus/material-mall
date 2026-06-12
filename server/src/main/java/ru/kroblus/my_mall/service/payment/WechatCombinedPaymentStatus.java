package ru.kroblus.my_mall.service.payment;

import java.util.List;

public record WechatCombinedPaymentStatus(
        String tradeState,
        String providerTransactionId,
        List<WechatSubOrderTransaction> subOrderTransactions) {

    public static WechatCombinedPaymentStatus closed() {
        return new WechatCombinedPaymentStatus("CLOSED", null, List.of());
    }

    public boolean isPaid() {
        return "SUCCESS".equalsIgnoreCase(tradeState);
    }

    public boolean isClosed() {
        return "CLOSED".equalsIgnoreCase(tradeState);
    }
}
