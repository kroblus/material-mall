package ru.kroblus.my_mall.service.payout;

public record WechatProfitSharingStatus(
        String providerSharingId,
        String status,
        String receiverResult,
        String failureReason) {

    public boolean isFinishedSuccessfully() {
        return "FINISHED".equalsIgnoreCase(status)
                && "SUCCESS".equalsIgnoreCase(receiverResult);
    }

    public boolean isFinishedWithFailure() {
        return "FINISHED".equalsIgnoreCase(status)
                && !"SUCCESS".equalsIgnoreCase(receiverResult);
    }
}
