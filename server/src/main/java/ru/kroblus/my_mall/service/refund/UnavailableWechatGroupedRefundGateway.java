package ru.kroblus.my_mall.service.refund;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;
import ru.kroblus.my_mall.entity.MerchantRefundRecord;
import ru.kroblus.my_mall.entity.PlatformSubsidyRecord;
import ru.kroblus.my_mall.entity.ProfitSharingRecord;

@Component
@ConditionalOnProperty(prefix = "app.wechat-pay", name = "enabled", havingValue = "false", matchIfMissing = true)
public class UnavailableWechatGroupedRefundGateway implements WechatGroupedRefundGateway {

    @Override
    public WechatReturnStatus returnProfitSharing(
            final MerchantRefundRecord refundRecord,
            final ProfitSharingRecord sharingRecord) {
        throw unavailable();
    }

    @Override
    public WechatRefundStatus dispatchRefund(final MerchantRefundRecord refundRecord) {
        throw unavailable();
    }

    @Override
    public WechatReturnStatus returnSubsidy(
            final MerchantRefundRecord refundRecord,
            final PlatformSubsidyRecord subsidyRecord) {
        throw unavailable();
    }

    @Override
    public WechatRefundStatus queryRefund(final MerchantRefundRecord refundRecord) {
        throw unavailable();
    }

    private ResponseStatusException unavailable() {
        return new ResponseStatusException(
                HttpStatus.SERVICE_UNAVAILABLE,
                "WeChat Pay provider adapter is not configured"
        );
    }
}
