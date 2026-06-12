package ru.kroblus.my_mall.service.payout;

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
import ru.kroblus.my_mall.entity.PlatformSubsidyRecord;

class OfficialWechatSubsidyGatewayTest {

    @Test
    @SuppressWarnings({"rawtypes", "unchecked"})
    void dispatchSendsPersistedPlatformCouponAllocation() throws Exception {
        final HttpClient httpClient = mock(HttpClient.class);
        final HttpResponse<Map> response = mock(HttpResponse.class);
        final ObjectMapper objectMapper = new ObjectMapper();
        final WechatPayProperties properties = new WechatPayProperties();
        properties.setWechatPayPublicKeyId("public-key-id");
        final OfficialWechatSubsidyGateway gateway =
                new OfficialWechatSubsidyGateway(httpClient, objectMapper, properties);
        final ArgumentCaptor<JsonRequestBody> bodyCaptor = ArgumentCaptor.forClass(JsonRequestBody.class);
        when(httpClient.post(
                any(HttpHeaders.class),
                eq("https://api.mch.weixin.qq.com/v3/ecommerce/subsidies/create"),
                bodyCaptor.capture(),
                eq(Map.class))).thenReturn(response);
        when(response.getServiceResponse()).thenReturn(Map.of(
                "subsidy_id", "provider-subsidy",
                "result", "SUCCESS"
        ));

        final WechatSubsidyStatus status = gateway.dispatch(record());

        final JsonNode request = objectMapper.readTree(bodyCaptor.getValue().getBody());
        assertThat(status.result()).isEqualTo("SUCCESS");
        assertThat(request.get("sub_mchid").asText()).isEqualTo("sub-merchant");
        assertThat(request.get("transaction_id").asText()).isEqualTo("sub-transaction");
        assertThat(request.get("amount").asInt()).isEqualTo(550);
        assertThat(request.get("out_subsidy_no").asText()).isEqualTo("subsidy-reference");
    }

    private PlatformSubsidyRecord record() {
        final Merchant merchant = new Merchant();
        merchant.setWechatSubMerchantId("sub-merchant");
        final MerchantOrderGroup group = new MerchantOrderGroup();
        group.setMerchant(merchant);
        final PlatformSubsidyRecord record = new PlatformSubsidyRecord();
        record.setMerchantOrderGroup(group);
        record.setAmount(new BigDecimal("5.50"));
        record.setSubsidyReference("subsidy-reference");
        record.setProviderTransactionId("sub-transaction");
        return record;
    }
}
