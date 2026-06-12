package ru.kroblus.my_mall.service.refund;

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
import ru.kroblus.my_mall.entity.MerchantRefundRecord;
import ru.kroblus.my_mall.entity.PlatformSubsidyRecord;
import ru.kroblus.my_mall.entity.ProfitSharingRecord;

class OfficialWechatGroupedRefundGatewayTest {

    @Test
    @SuppressWarnings({"rawtypes", "unchecked"})
    void commissionReturnUsesStableRefundDerivedReference() throws Exception {
        final HttpClient httpClient = mock(HttpClient.class);
        final HttpResponse<Map> response = mock(HttpResponse.class);
        final ObjectMapper objectMapper = new ObjectMapper();
        final OfficialWechatGroupedRefundGateway gateway =
                new OfficialWechatGroupedRefundGateway(httpClient, objectMapper, properties());
        final ArgumentCaptor<JsonRequestBody> bodyCaptor = ArgumentCaptor.forClass(JsonRequestBody.class);
        when(httpClient.post(
                any(HttpHeaders.class),
                eq("https://api.mch.weixin.qq.com/v3/ecommerce/profitsharing/returnorders"),
                bodyCaptor.capture(),
                eq(Map.class))).thenReturn(response);
        when(response.getServiceResponse()).thenReturn(Map.of(
                "return_no", "provider-sharing-return",
                "result", "SUCCESS"
        ));

        final WechatReturnStatus status = gateway.returnProfitSharing(refundRecord(), sharingRecord());

        final JsonNode request = objectMapper.readTree(bodyCaptor.getValue().getBody());
        assertThat(status.isSuccessful()).isTrue();
        assertThat(request.get("out_order_no").asText()).isEqualTo("sharing-reference");
        assertThat(request.get("out_return_no").asText()).isEqualTo("refund-referencePS");
        assertThat(request.get("return_mchid").asText()).isEqualTo("platform-merchant");
        assertThat(request.get("amount").asInt()).isEqualTo(850);
    }

    @Test
    @SuppressWarnings({"rawtypes", "unchecked"})
    void refundApplicationUsesMerchantPaidAllocation() throws Exception {
        final HttpClient httpClient = mock(HttpClient.class);
        final HttpResponse<Map> response = mock(HttpResponse.class);
        final ObjectMapper objectMapper = new ObjectMapper();
        final OfficialWechatGroupedRefundGateway gateway =
                new OfficialWechatGroupedRefundGateway(httpClient, objectMapper, properties());
        final ArgumentCaptor<JsonRequestBody> bodyCaptor = ArgumentCaptor.forClass(JsonRequestBody.class);
        when(httpClient.post(
                any(HttpHeaders.class),
                eq("https://api.mch.weixin.qq.com/v3/ecommerce/refunds/apply"),
                bodyCaptor.capture(),
                eq(Map.class))).thenReturn(response);
        when(response.getServiceResponse()).thenReturn(Map.of("refund_id", "provider-refund"));

        final WechatRefundStatus status = gateway.dispatchRefund(refundRecord());

        final JsonNode request = objectMapper.readTree(bodyCaptor.getValue().getBody());
        assertThat(status.status()).isEqualTo("PROCESSING");
        assertThat(request.get("out_refund_no").asText()).isEqualTo("refund-reference");
        assertThat(request.at("/amount/refund").asInt()).isEqualTo(7200);
        assertThat(request.at("/amount/total").asInt()).isEqualTo(7200);
    }

    @Test
    @SuppressWarnings({"rawtypes", "unchecked"})
    void subsidyReturnUsesAcceptedProviderRefundId() throws Exception {
        final HttpClient httpClient = mock(HttpClient.class);
        final HttpResponse<Map> response = mock(HttpResponse.class);
        final ObjectMapper objectMapper = new ObjectMapper();
        final OfficialWechatGroupedRefundGateway gateway =
                new OfficialWechatGroupedRefundGateway(httpClient, objectMapper, properties());
        final ArgumentCaptor<JsonRequestBody> bodyCaptor = ArgumentCaptor.forClass(JsonRequestBody.class);
        when(httpClient.post(
                any(HttpHeaders.class),
                eq("https://api.mch.weixin.qq.com/v3/ecommerce/subsidies/return"),
                bodyCaptor.capture(),
                eq(Map.class))).thenReturn(response);
        when(response.getServiceResponse()).thenReturn(Map.of(
                "subsidy_refund_id", "provider-subsidy-return",
                "result", "SUCCESS"
        ));

        gateway.returnSubsidy(refundRecord(), subsidyRecord());

        final JsonNode request = objectMapper.readTree(bodyCaptor.getValue().getBody());
        assertThat(request.get("refund_id").asText()).isEqualTo("provider-refund");
        assertThat(request.get("subsidy_id").asText()).isEqualTo("provider-subsidy");
        assertThat(request.get("out_order_no").asText()).isEqualTo("refund-referenceSS");
        assertThat(request.get("amount").asInt()).isEqualTo(800);
    }

    private WechatPayProperties properties() {
        final WechatPayProperties properties = new WechatPayProperties();
        properties.setMerchantId("platform-merchant");
        properties.setAppId("platform-app");
        return properties;
    }

    private MerchantRefundRecord refundRecord() {
        final Merchant merchant = new Merchant();
        merchant.setWechatSubMerchantId("sub-merchant");
        final MerchantOrderGroup group = new MerchantOrderGroup();
        group.setMerchant(merchant);
        group.setCustomerPaidAllocation(new BigDecimal("72.00"));
        final MerchantRefundRecord record = new MerchantRefundRecord();
        record.setMerchantOrderGroup(group);
        record.setRefundReference("refund-reference");
        record.setAmount(new BigDecimal("72.00"));
        record.setReason("Approved refund");
        record.setProviderTransactionId("sub-transaction");
        record.setProviderRefundId("provider-refund");
        return record;
    }

    private ProfitSharingRecord sharingRecord() {
        final ProfitSharingRecord record = new ProfitSharingRecord();
        record.setSharingReference("sharing-reference");
        record.setAmount(new BigDecimal("8.50"));
        return record;
    }

    private PlatformSubsidyRecord subsidyRecord() {
        final PlatformSubsidyRecord record = new PlatformSubsidyRecord();
        record.setProviderSubsidyId("provider-subsidy");
        record.setAmount(new BigDecimal("8.00"));
        return record;
    }
}
