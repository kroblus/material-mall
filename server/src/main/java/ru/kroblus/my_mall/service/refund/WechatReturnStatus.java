package ru.kroblus.my_mall.service.refund;

public record WechatReturnStatus(
        String providerReturnId,
        String result,
        String failureReason) {

    public boolean isSuccessful() {
        return "SUCCESS".equalsIgnoreCase(result);
    }

    public boolean isFailed() {
        return "FAILED".equalsIgnoreCase(result) || "FAIL".equalsIgnoreCase(result);
    }
}
