package ru.kroblus.my_mall.service.payment;

import java.util.List;
import ru.kroblus.my_mall.dto.response.CheckoutQuoteDTO;
import ru.kroblus.my_mall.entity.CartItem;
import ru.kroblus.my_mall.entity.PaymentAttempt;
import ru.kroblus.my_mall.entity.PaymentAttemptItem;

public interface WechatCombinedPaymentGateway {

    String createCheckoutUrl(
            PaymentAttempt paymentAttempt,
            List<CartItem> cartItems,
            CheckoutQuoteDTO quote,
            WechatPayClientContext clientContext);

    WechatCombinedPaymentStatus query(PaymentAttempt paymentAttempt);

    void close(PaymentAttempt paymentAttempt, List<PaymentAttemptItem> paymentAttemptItems);
}
