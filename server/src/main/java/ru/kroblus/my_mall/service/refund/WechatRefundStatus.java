package ru.kroblus.my_mall.service.refund;

public record WechatRefundStatus(
        String providerRefundId,
        String status) {
}
