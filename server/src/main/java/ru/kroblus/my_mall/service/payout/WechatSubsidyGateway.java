package ru.kroblus.my_mall.service.payout;

import ru.kroblus.my_mall.entity.PlatformSubsidyRecord;

public interface WechatSubsidyGateway {

    WechatSubsidyStatus dispatch(PlatformSubsidyRecord subsidyRecord);
}
