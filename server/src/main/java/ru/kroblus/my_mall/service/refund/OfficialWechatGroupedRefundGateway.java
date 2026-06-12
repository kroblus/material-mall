package ru.kroblus.my_mall.service.refund;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.wechat.pay.java.core.http.HttpClient;
import com.wechat.pay.java.core.http.HttpHeaders;
import com.wechat.pay.java.core.http.JsonRequestBody;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;
import ru.kroblus.my_mall.config.WechatPayProperties;
import ru.kroblus.my_mall.entity.Merchant;
import ru.kroblus.my_mall.entity.MerchantRefundRecord;
import ru.kroblus.my_mall.entity.PlatformSubsidyRecord;
import ru.kroblus.my_mall.entity.ProfitSharingRecord;

@Component
@ConditionalOnProperty(prefix = "app.wechat-pay", name = "enabled", havingValue = "true")
public class OfficialWechatGroupedRefundGateway implements WechatGroupedRefundGateway {

    private static final String CURRENCY = "CNY";
    private final HttpClient httpClient;
    private final ObjectMapper objectMapper;
    private final WechatPayProperties properties;

    public OfficialWechatGroupedRefundGateway(
            final HttpClient httpClient,
            final ObjectMapper objectMapper,
            final WechatPayProperties properties) {
        this.httpClient = httpClient;
        this.objectMapper = objectMapper;
        this.properties = properties;
    }

    @Override
    public WechatReturnStatus returnProfitSharing(
            final MerchantRefundRecord refundRecord,
            final ProfitSharingRecord sharingRecord) {
        final Map<String, Object> request = new LinkedHashMap<>();
        request.put("sub_mchid", subMerchantId(refundRecord));
        request.put("out_order_no", sharingRecord.getSharingReference());
        request.put("out_return_no", sharingReturnReference(refundRecord));
        request.put("return_mchid", properties.getMerchantId());
        request.put("amount", cents(sharingRecord.getAmount()));
        request.put("description", "Online Stone merchant-group refund commission return");
        request.put("transaction_id", refundRecord.getProviderTransactionId());
        return postReturn(
                "/v3/ecommerce/profitsharing/returnorders",
                request,
                "return_no",
                "result",
                "fail_reason",
                "WeChat Pay profit-sharing return failed"
        );
    }

    @Override
    public WechatRefundStatus dispatchRefund(final MerchantRefundRecord refundRecord) {
        final Map<String, Object> amount = new LinkedHashMap<>();
        amount.put("refund", cents(refundRecord.getAmount()));
        amount.put("total", cents(refundRecord.getMerchantOrderGroup().getCustomerPaidAllocation()));
        amount.put("currency", CURRENCY);

        final Map<String, Object> request = new LinkedHashMap<>();
        request.put("sub_mchid", subMerchantId(refundRecord));
        request.put("sp_appid", properties.getAppId());
        request.put("transaction_id", refundRecord.getProviderTransactionId());
        request.put("out_refund_no", refundRecord.getRefundReference());
        request.put("reason", refundRecord.getReason());
        request.put("amount", amount);
        request.put("refund_account", "REFUND_SOURCE_SUB_MERCHANT");
        try {
            final Map<?, ?> response = httpClient.post(
                    jsonHeaders(),
                    properties.getApiBaseUrl() + "/v3/ecommerce/refunds/apply",
                    jsonBody(request),
                    Map.class
            ).getServiceResponse();
            return refundStatus(response);
        } catch (JsonProcessingException exception) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Unable to prepare refund request");
        } catch (RuntimeException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "WeChat Pay refund request failed");
        }
    }

    @Override
    public WechatReturnStatus returnSubsidy(
            final MerchantRefundRecord refundRecord,
            final PlatformSubsidyRecord subsidyRecord) {
        final Map<String, Object> request = new LinkedHashMap<>();
        request.put("sub_mchid", subMerchantId(refundRecord));
        request.put("out_order_no", subsidyReturnReference(refundRecord));
        request.put("transaction_id", refundRecord.getProviderTransactionId());
        request.put("refund_id", requireValue(refundRecord.getProviderRefundId(), "provider refund ID"));
        request.put("amount", cents(subsidyRecord.getAmount()));
        request.put("description", "Online Stone merchant-group refund subsidy return");
        request.put("subsidy_id", requireValue(subsidyRecord.getProviderSubsidyId(), "provider subsidy ID"));
        return postReturn(
                "/v3/ecommerce/subsidies/return",
                request,
                "subsidy_refund_id",
                "result",
                null,
                "WeChat Pay subsidy return failed"
        );
    }

    @Override
    public WechatRefundStatus queryRefund(final MerchantRefundRecord refundRecord) {
        try {
            final Map<?, ?> response = httpClient.get(
                    jsonHeaders(),
                    properties.getApiBaseUrl()
                            + "/v3/ecommerce/refunds/id/"
                            + encode(requireValue(refundRecord.getProviderRefundId(), "provider refund ID"))
                            + "?sub_mchid="
                            + encode(subMerchantId(refundRecord)),
                    Map.class
            ).getServiceResponse();
            return refundStatus(response);
        } catch (RuntimeException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "WeChat Pay refund query failed");
        }
    }

    private WechatReturnStatus postReturn(
            final String path,
            final Map<String, Object> request,
            final String providerReturnIdField,
            final String resultField,
            final String failureReasonField,
            final String failureMessage) {
        try {
            final Map<?, ?> response = httpClient.post(
                    jsonHeaders(),
                    properties.getApiBaseUrl() + path,
                    jsonBody(request),
                    Map.class
            ).getServiceResponse();
            return new WechatReturnStatus(
                    requiredString(response, providerReturnIdField),
                    requiredString(response, resultField),
                    failureReasonField == null ? null : optionalString(response, failureReasonField)
            );
        } catch (JsonProcessingException exception) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Unable to prepare provider return");
        } catch (RuntimeException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, failureMessage);
        }
    }

    private WechatRefundStatus refundStatus(final Map<?, ?> response) {
        return new WechatRefundStatus(
                requiredString(response, "refund_id"),
                optionalString(response, "status") == null ? "PROCESSING" : optionalString(response, "status")
        );
    }

    private String subMerchantId(final MerchantRefundRecord refundRecord) {
        final Merchant merchant = refundRecord.getMerchantOrderGroup().getMerchant();
        return requireValue(merchant.getWechatSubMerchantId(), "sub-merchant ID");
    }

    private HttpHeaders jsonHeaders() {
        final HttpHeaders headers = new HttpHeaders();
        headers.addHeader("Accept", "application/json");
        return headers;
    }

    private JsonRequestBody jsonBody(final Map<String, Object> request) throws JsonProcessingException {
        return new JsonRequestBody.Builder()
                .body(objectMapper.writeValueAsString(request))
                .build();
    }

    private String requiredString(final Map<?, ?> values, final String key) {
        return requireValue(optionalString(values, key), "WeChat Pay field: " + key);
    }

    private String optionalString(final Map<?, ?> values, final String key) {
        final Object value = values.get(key);
        return value instanceof String text && !text.isBlank() ? text : null;
    }

    private String requireValue(final String value, final String name) {
        if (value == null || value.isBlank()) {
            throw new IllegalArgumentException("missing " + name);
        }
        return value;
    }

    private long cents(final BigDecimal amount) {
        return amount.setScale(2, RoundingMode.HALF_UP).movePointRight(2).longValueExact();
    }

    private String sharingReturnReference(final MerchantRefundRecord refundRecord) {
        return refundRecord.getRefundReference() + "PS";
    }

    private String subsidyReturnReference(final MerchantRefundRecord refundRecord) {
        return refundRecord.getRefundReference() + "SS";
    }

    private String encode(final String value) {
        return URLEncoder.encode(value, StandardCharsets.UTF_8);
    }
}
