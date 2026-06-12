package ru.kroblus.my_mall.service.payout;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;
import ru.kroblus.my_mall.entity.ProfitSharingRecord;

@Component
@ConditionalOnProperty(prefix = "app.wechat-pay", name = "enabled", havingValue = "false", matchIfMissing = true)
public class UnavailableWechatProfitSharingGateway implements WechatProfitSharingGateway {

    @Override
    public WechatProfitSharingStatus dispatch(final ProfitSharingRecord sharingRecord) {
        throw unavailable();
    }

    @Override
    public WechatProfitSharingStatus query(final ProfitSharingRecord sharingRecord) {
        throw unavailable();
    }

    private ResponseStatusException unavailable() {
        return new ResponseStatusException(
                HttpStatus.SERVICE_UNAVAILABLE,
                "WeChat Pay provider adapter is not configured"
        );
    }
}
