package ru.kroblus.my_mall.service.payment;

import java.util.List;
import org.springframework.boot.autoconfigure.condition.ConditionalOnExpression;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;
import ru.kroblus.my_mall.dto.response.CheckoutQuoteDTO;
import ru.kroblus.my_mall.entity.CartItem;
import ru.kroblus.my_mall.entity.PaymentAttempt;
import ru.kroblus.my_mall.entity.PaymentAttemptItem;

@Component
@ConditionalOnProperty(prefix = "app.wechat-pay", name = "enabled", havingValue = "false", matchIfMissing = true)
@ConditionalOnExpression("'${app.wechat-pay.demo-mode:false}' == 'false'")
public class UnavailableWechatCombinedPaymentGateway implements WechatCombinedPaymentGateway {

    @Override
    public String createCheckoutUrl(
            final PaymentAttempt paymentAttempt,
            final List<CartItem> cartItems,
            final CheckoutQuoteDTO quote,
            final WechatPayClientContext clientContext) {
        throw new ResponseStatusException(
                HttpStatus.SERVICE_UNAVAILABLE,
                "WeChat Pay provider adapter is not configured"
        );
    }

    @Override
    public WechatCombinedPaymentStatus query(final PaymentAttempt paymentAttempt) {
        throw unavailable();
    }

    @Override
    public void close(
            final PaymentAttempt paymentAttempt,
            final List<PaymentAttemptItem> paymentAttemptItems) {
        throw unavailable();
    }

    private ResponseStatusException unavailable() {
        return new ResponseStatusException(
                HttpStatus.SERVICE_UNAVAILABLE,
                "WeChat Pay provider adapter is not configured"
        );
    }
}
