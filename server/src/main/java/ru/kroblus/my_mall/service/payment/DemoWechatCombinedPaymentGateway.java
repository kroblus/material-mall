package ru.kroblus.my_mall.service.payment;

import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnExpression;
import org.springframework.stereotype.Component;
import org.springframework.web.util.UriComponentsBuilder;
import ru.kroblus.my_mall.dto.response.CheckoutQuoteDTO;
import ru.kroblus.my_mall.entity.CartItem;
import ru.kroblus.my_mall.entity.PaymentAttempt;
import ru.kroblus.my_mall.entity.PaymentAttemptItem;

@Component
@ConditionalOnExpression("'${app.wechat-pay.enabled:false}' == 'false' && '${app.wechat-pay.demo-mode:false}' == 'true'")
public class DemoWechatCombinedPaymentGateway implements WechatCombinedPaymentGateway {

    private final String frontendUrl;

    public DemoWechatCombinedPaymentGateway(
            @Value("${app.frontend-url:http://localhost:3000}") final String frontendUrl) {
        this.frontendUrl = frontendUrl;
    }

    @Override
    public String createCheckoutUrl(
            final PaymentAttempt paymentAttempt,
            final List<CartItem> cartItems,
            final CheckoutQuoteDTO quote,
            final WechatPayClientContext clientContext) {
        return UriComponentsBuilder.fromUriString(frontendUrl)
                .pathSegment("payments", "wechat", paymentAttempt.getPaymentReference())
                .queryParam("demo", "1")
                .build()
                .toUriString();
    }

    @Override
    public WechatCombinedPaymentStatus query(final PaymentAttempt paymentAttempt) {
        if (WechatPaymentService.STATUS_PAID.equals(paymentAttempt.getStatus())) {
            return new WechatCombinedPaymentStatus(
                    "SUCCESS",
                    paymentAttempt.getProviderTransactionId(),
                    List.of()
            );
        }
        return new WechatCombinedPaymentStatus("NOTPAY", null, List.of());
    }

    @Override
    public void close(
            final PaymentAttempt paymentAttempt,
            final List<PaymentAttemptItem> paymentAttemptItems) {
        // No remote provider order exists in local demo mode.
    }
}
