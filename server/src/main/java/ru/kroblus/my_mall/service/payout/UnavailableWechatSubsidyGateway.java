package ru.kroblus.my_mall.service.payout;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;
import ru.kroblus.my_mall.entity.PlatformSubsidyRecord;

@Component
@ConditionalOnProperty(prefix = "app.wechat-pay", name = "enabled", havingValue = "false", matchIfMissing = true)
public class UnavailableWechatSubsidyGateway implements WechatSubsidyGateway {

    @Override
    public WechatSubsidyStatus dispatch(final PlatformSubsidyRecord subsidyRecord) {
        throw new ResponseStatusException(
                HttpStatus.SERVICE_UNAVAILABLE,
                "WeChat Pay provider adapter is not configured"
        );
    }
}
