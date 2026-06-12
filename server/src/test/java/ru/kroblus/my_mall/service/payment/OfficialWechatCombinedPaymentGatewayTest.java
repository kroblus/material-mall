package ru.kroblus.my_mall.service.payment;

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
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import ru.kroblus.my_mall.config.WechatPayProperties;
import ru.kroblus.my_mall.dto.response.CheckoutQuoteDTO;
import ru.kroblus.my_mall.entity.CartItem;
import ru.kroblus.my_mall.entity.Merchant;
import ru.kroblus.my_mall.entity.PaymentAttempt;
import ru.kroblus.my_mall.entity.PaymentAttemptItem;
import ru.kroblus.my_mall.entity.Product;

class OfficialWechatCombinedPaymentGatewayTest {

    @Test
    @SuppressWarnings({"rawtypes", "unchecked"})
    void nativeCheckoutGroupsStoreOrdersAndPreservesTotalAmount() throws Exception {
        final HttpClient httpClient = mock(HttpClient.class);
        final HttpResponse<Map> response = mock(HttpResponse.class);
        final ObjectMapper objectMapper = new ObjectMapper();
        final WechatPayProperties properties = properties();
        final OfficialWechatCombinedPaymentGateway gateway =
                new OfficialWechatCombinedPaymentGateway(httpClient, objectMapper, properties);
        final ArgumentCaptor<JsonRequestBody> bodyCaptor = ArgumentCaptor.forClass(JsonRequestBody.class);

        when(httpClient.post(
                any(HttpHeaders.class),
                eq("https://api.mch.weixin.qq.com/v3/combine-transactions/native"),
                bodyCaptor.capture(),
                eq(Map.class))).thenReturn(response);
        when(response.getServiceResponse()).thenReturn(Map.of("code_url", "weixin://checkout"));

        final PaymentAttempt paymentAttempt = paymentAttempt();
        final CheckoutQuoteDTO quote = new CheckoutQuoteDTO(
                new BigDecimal("30.00"),
                BigDecimal.ZERO,
                new BigDecimal("5.00"),
                new BigDecimal("25.00"),
                List.of()
        );
        final String checkoutUrl = gateway.createCheckoutUrl(
                paymentAttempt,
                List.of(cartItem(1, "sub-merchant-1", "Basket", "10.00"),
                        cartItem(2, "sub-merchant-2", "Blanket", "20.00")),
                quote,
                new WechatPayClientContext("127.0.0.1")
        );

        final JsonNode request = objectMapper.readTree(bodyCaptor.getValue().getBody());
        final JsonNode subOrders = request.get("sub_orders");
        assertThat(checkoutUrl).isEqualTo("weixin://checkout");
        assertThat(subOrders.size()).isEqualTo(2);
        assertThat(subOrders.get(0).at("/amount/total_amount").asInt()
                + subOrders.get(1).at("/amount/total_amount").asInt()).isEqualTo(2500);
        assertThat(subOrders.get(0).get("sub_mchid").asText()).isEqualTo("sub-merchant-1");
        assertThat(subOrders.get(0).at("/settle_info/profit_sharing").asBoolean()).isTrue();
        assertThat(subOrders.get(0).at("/settle_info/subsidy_amount").asInt()
                + subOrders.get(1).at("/settle_info/subsidy_amount").asInt()).isEqualTo(500);
    }

    @Test
    @SuppressWarnings({"rawtypes", "unchecked"})
    void queryRecognizesPaidCombinedOrder() {
        final HttpClient httpClient = mock(HttpClient.class);
        final HttpResponse<Map> response = mock(HttpResponse.class);
        final OfficialWechatCombinedPaymentGateway gateway =
                new OfficialWechatCombinedPaymentGateway(httpClient, new ObjectMapper(), properties());
        when(httpClient.get(
                any(HttpHeaders.class),
                eq("https://api.mch.weixin.qq.com/v3/combine-transactions/out-trade-no/"
                        + "12345678901234567890123456789012"),
                eq(Map.class))).thenReturn(response);
        when(response.getServiceResponse()).thenReturn(Map.of(
                "sub_orders", List.of(
                        Map.of("sub_mchid", "sub-merchant-2", "transaction_id", "transaction-2",
                                "trade_state", "SUCCESS"),
                        Map.of("sub_mchid", "sub-merchant-1", "transaction_id", "transaction-1",
                                "trade_state", "SUCCESS")
                )
        ));

        final WechatCombinedPaymentStatus status = gateway.query(paymentAttempt());

        assertThat(status.isPaid()).isTrue();
        assertThat(status.providerTransactionId()).hasSize(64);
        assertThat(status.subOrderTransactions()).hasSize(2);
    }

    @Test
    @SuppressWarnings({"rawtypes", "unchecked"})
    void closeReusesTheSameStoreOrderReferenceAsCheckout() throws Exception {
        final HttpClient httpClient = mock(HttpClient.class);
        final HttpResponse<Void> response = mock(HttpResponse.class);
        final ObjectMapper objectMapper = new ObjectMapper();
        final OfficialWechatCombinedPaymentGateway gateway =
                new OfficialWechatCombinedPaymentGateway(httpClient, objectMapper, properties());
        final ArgumentCaptor<JsonRequestBody> bodyCaptor = ArgumentCaptor.forClass(JsonRequestBody.class);
        when(httpClient.post(
                any(HttpHeaders.class),
                eq("https://api.mch.weixin.qq.com/v3/combine-transactions/out-trade-no/"
                        + "12345678901234567890123456789012/close"),
                bodyCaptor.capture(),
                eq(Void.class))).thenReturn(response);

        gateway.close(paymentAttempt(), List.of(paymentAttemptItem(
                1, "sub-merchant-1", "Basket", "10.00")));

        final JsonNode request = objectMapper.readTree(bodyCaptor.getValue().getBody());
        assertThat(request.at("/sub_orders/0/out_trade_no").asText())
                .isEqualTo("12345678901234567890M0000000001");
        assertThat(request.at("/sub_orders/0/sub_mchid").asText()).isEqualTo("sub-merchant-1");
    }

    private WechatPayProperties properties() {
        final WechatPayProperties properties = new WechatPayProperties();
        properties.setMerchantId("platform-merchant");
        properties.setAppId("platform-app");
        properties.setNotifyUrl("https://api.example.com/api/payments/wechat/notify");
        properties.setStorefrontUrl("https://shop.example.com");
        return properties;
    }

    private PaymentAttempt paymentAttempt() {
        final PaymentAttempt paymentAttempt = new PaymentAttempt();
        paymentAttempt.setPaymentReference("12345678901234567890123456789012");
        paymentAttempt.setChannel("NATIVE");
        paymentAttempt.setExpiresAt(OffsetDateTime.now().plusMinutes(15));
        return paymentAttempt;
    }

    private CartItem cartItem(
            final int merchantId,
            final String subMerchantId,
            final String productName,
            final String price) {
        final Merchant merchant = new Merchant();
        merchant.setMerchantId(merchantId);
        merchant.setWechatSubMerchantId(subMerchantId);
        final Product product = new Product();
        product.setMerchant(merchant);
        product.setProductName(productName);
        product.setPrice(new BigDecimal(price));
        final CartItem cartItem = new CartItem();
        cartItem.setProduct(product);
        cartItem.setQuantity(1);
        return cartItem;
    }

    private PaymentAttemptItem paymentAttemptItem(
            final int merchantId,
            final String subMerchantId,
            final String productName,
            final String price) {
        final CartItem cartItem = cartItem(merchantId, subMerchantId, productName, price);
        final PaymentAttemptItem paymentAttemptItem = new PaymentAttemptItem();
        paymentAttemptItem.setMerchant(cartItem.getProduct().getMerchant());
        paymentAttemptItem.setProduct(cartItem.getProduct());
        paymentAttemptItem.setQuantity(cartItem.getQuantity());
        paymentAttemptItem.setUnitPrice(cartItem.getProduct().getPrice());
        return paymentAttemptItem;
    }
}
