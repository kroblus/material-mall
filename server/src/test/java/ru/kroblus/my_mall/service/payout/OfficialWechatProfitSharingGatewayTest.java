package ru.kroblus.my_mall.service.payout;

import ru.kroblus.my_mall.service.payment.WechatPaySensitiveDataEncryptor;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.wechat.pay.java.core.http.HttpClient;
import com.wechat.pay.java.core.http.HttpHeaders;
import com.wechat.pay.java.core.http.HttpResponse;
import com.wechat.pay.java.core.http.JsonRequestBody;
import java.math.BigDecimal;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import ru.kroblus.my_mall.config.WechatPayProperties;
import ru.kroblus.my_mall.entity.Merchant;
import ru.kroblus.my_mall.entity.MerchantOrderGroup;
import ru.kroblus.my_mall.entity.ProfitSharingRecord;

class OfficialWechatProfitSharingGatewayTest {

    @Test
    @SuppressWarnings({"rawtypes", "unchecked"})
    void dispatchSendsPlatformCommissionAndFinishesMerchantSettlement() throws Exception {
        final HttpClient httpClient = mock(HttpClient.class);
        final HttpResponse<Map> response = mock(HttpResponse.class);
        final WechatPaySensitiveDataEncryptor encryptor = mock(WechatPaySensitiveDataEncryptor.class);
        final ObjectMapper objectMapper = new ObjectMapper();
        final OfficialWechatProfitSharingGateway gateway = new OfficialWechatProfitSharingGateway(
                httpClient,
                objectMapper,
                properties(),
                encryptor
        );
        final ArgumentCaptor<JsonRequestBody> bodyCaptor = ArgumentCaptor.forClass(JsonRequestBody.class);
        when(encryptor.encrypt("Online Stone Platform")).thenReturn("encrypted-platform-name");
        when(httpClient.post(
                any(HttpHeaders.class),
                eq("https://api.mch.weixin.qq.com/v3/ecommerce/profitsharing/orders"),
                bodyCaptor.capture(),
                eq(Map.class))).thenReturn(response);
        when(response.getServiceResponse()).thenReturn(Map.of(
                "order_id", "sharing-order-id",
                "status", "PROCESSING",
                "receivers", java.util.List.of(Map.of("result", "PENDING"))
        ));

        final WechatProfitSharingStatus status = gateway.dispatch(record("8.50"));

        final JsonNode request = objectMapper.readTree(bodyCaptor.getValue().getBody());
        assertThat(status.status()).isEqualTo("PROCESSING");
        assertThat(request.get("sub_mchid").asText()).isEqualTo("sub-merchant");
        assertThat(request.get("transaction_id").asText()).isEqualTo("sub-transaction");
        assertThat(request.get("finish").asBoolean()).isTrue();
        assertThat(request.at("/receivers/0/receiver_account").asText()).isEqualTo("platform-merchant");
        assertThat(request.at("/receivers/0/amount").asInt()).isEqualTo(850);
        assertThat(request.at("/receivers/0/receiver_name").asText()).isEqualTo("encrypted-platform-name");
    }

    @Test
    @SuppressWarnings({"rawtypes", "unchecked"})
    void zeroCommissionUsesFinishOrderInsteadOfSendingEmptyReceiver() {
        final HttpClient httpClient = mock(HttpClient.class);
        final HttpResponse<Map> response = mock(HttpResponse.class);
        final OfficialWechatProfitSharingGateway gateway = new OfficialWechatProfitSharingGateway(
                httpClient,
                new ObjectMapper(),
                properties(),
                mock(WechatPaySensitiveDataEncryptor.class)
        );
        when(httpClient.post(
                any(HttpHeaders.class),
                eq("https://api.mch.weixin.qq.com/v3/ecommerce/profitsharing/finish-order"),
                any(JsonRequestBody.class),
                eq(Map.class))).thenReturn(response);
        when(response.getServiceResponse()).thenReturn(Map.of("order_id", "finish-order-id"));

        final WechatProfitSharingStatus status = gateway.dispatch(record("0.00"));

        assertThat(status.providerSharingId()).isEqualTo("finish-order-id");
        assertThat(status.status()).isEqualTo("PROCESSING");
    }

    private WechatPayProperties properties() {
        final WechatPayProperties properties = new WechatPayProperties();
        properties.setMerchantId("platform-merchant");
        properties.setAppId("platform-app");
        properties.setWechatPayPublicKeyId("public-key-id");
        properties.setPlatformMerchantName("Online Stone Platform");
        return properties;
    }

    private ProfitSharingRecord record(final String amount) {
        final Merchant merchant = new Merchant();
        merchant.setWechatSubMerchantId("sub-merchant");
        final MerchantOrderGroup group = new MerchantOrderGroup();
        group.setMerchant(merchant);
        final ProfitSharingRecord record = new ProfitSharingRecord();
        record.setMerchantOrderGroup(group);
        record.setAmount(new BigDecimal(amount));
        record.setSharingReference("sharing-reference");
        record.setProviderTransactionId("sub-transaction");
        return record;
    }
}
