package ru.kroblus.my_mall.service.payment;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.wechat.pay.java.core.notification.NotificationParser;
import com.wechat.pay.java.core.notification.RequestParam;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;

class OfficialWechatPaymentNotificationVerifierTest {

    @Test
    @SuppressWarnings({"rawtypes", "unchecked"})
    void verifiedCombinedPaymentProducesStableProviderDigest() {
        final NotificationParser parser = mock(NotificationParser.class);
        final OfficialWechatPaymentNotificationVerifier verifier =
                new OfficialWechatPaymentNotificationVerifier(parser);
        when(parser.parse(any(RequestParam.class), eq(Map.class))).thenReturn(Map.of(
                "combine_out_trade_no", "payment-ref",
                "sub_orders", List.of(
                        Map.of("sub_mchid", "sub-merchant-2", "transaction_id", "transaction-2",
                                "trade_state", "SUCCESS"),
                        Map.of("sub_mchid", "sub-merchant-1", "transaction_id", "transaction-1",
                                "trade_state", "SUCCESS")
                )
        ));

        final VerifiedWechatPaymentNotification notification =
                verifier.verify("timestamp", "nonce", "signature", "serial", "{}");

        assertThat(notification.paymentReference()).isEqualTo("payment-ref");
        assertThat(notification.tradeState()).isEqualTo("SUCCESS");
        assertThat(notification.providerTransactionId()).hasSize(64);
        assertThat(notification.subOrderTransactions()).hasSize(2);
    }
}
