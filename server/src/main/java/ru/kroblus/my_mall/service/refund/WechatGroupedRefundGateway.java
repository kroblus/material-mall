package ru.kroblus.my_mall.service.refund;

import ru.kroblus.my_mall.entity.MerchantRefundRecord;
import ru.kroblus.my_mall.entity.PlatformSubsidyRecord;
import ru.kroblus.my_mall.entity.ProfitSharingRecord;

public interface WechatGroupedRefundGateway {

    WechatReturnStatus returnProfitSharing(
            MerchantRefundRecord refundRecord,
            ProfitSharingRecord sharingRecord);

    WechatRefundStatus dispatchRefund(MerchantRefundRecord refundRecord);

    WechatReturnStatus returnSubsidy(
            MerchantRefundRecord refundRecord,
            PlatformSubsidyRecord subsidyRecord);

    WechatRefundStatus queryRefund(MerchantRefundRecord refundRecord);
}
