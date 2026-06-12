package ru.kroblus.my_mall.service.payout;

import ru.kroblus.my_mall.entity.ProfitSharingRecord;

public interface WechatProfitSharingGateway {

    WechatProfitSharingStatus dispatch(ProfitSharingRecord sharingRecord);

    WechatProfitSharingStatus query(ProfitSharingRecord sharingRecord);
}
