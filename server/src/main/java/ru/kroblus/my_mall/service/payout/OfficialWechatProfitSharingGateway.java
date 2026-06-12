package ru.kroblus.my_mall.service.payout;

import ru.kroblus.my_mall.service.payment.WechatPaySensitiveDataEncryptor;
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
import java.util.List;
import java.util.Map;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;
import ru.kroblus.my_mall.config.WechatPayProperties;
import ru.kroblus.my_mall.entity.Merchant;
import ru.kroblus.my_mall.entity.ProfitSharingRecord;

@Component
@ConditionalOnProperty(prefix = "app.wechat-pay", name = "enabled", havingValue = "true")
public class OfficialWechatProfitSharingGateway implements WechatProfitSharingGateway {

    private final HttpClient httpClient;
    private final ObjectMapper objectMapper;
    private final WechatPayProperties properties;
    private final WechatPaySensitiveDataEncryptor sensitiveDataEncryptor;

    public OfficialWechatProfitSharingGateway(
            final HttpClient httpClient,
            final ObjectMapper objectMapper,
            final WechatPayProperties properties,
            final WechatPaySensitiveDataEncryptor sensitiveDataEncryptor) {
        this.httpClient = httpClient;
        this.objectMapper = objectMapper;
        this.properties = properties;
        this.sensitiveDataEncryptor = sensitiveDataEncryptor;
    }

    @Override
    public WechatProfitSharingStatus dispatch(final ProfitSharingRecord sharingRecord) {
        return sharingRecord.getAmount().compareTo(BigDecimal.ZERO) == 0
                ? finishWithoutCommission(sharingRecord)
                : dispatchCommission(sharingRecord);
    }

    @Override
    public WechatProfitSharingStatus query(final ProfitSharingRecord sharingRecord) {
        try {
            final Map<?, ?> response = httpClient.get(
                    jsonHeaders(),
                    properties.getApiBaseUrl() + "/v3/ecommerce/profitsharing/orders"
                            + "?sub_mchid=" + encode(subMerchantId(sharingRecord))
                            + "&transaction_id=" + encode(sharingRecord.getProviderTransactionId())
                            + "&out_order_no=" + encode(sharingRecord.getSharingReference()),
                    Map.class
            ).getServiceResponse();
            return status(response);
        } catch (RuntimeException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "WeChat Pay profit-sharing query failed");
        }
    }

    private WechatProfitSharingStatus dispatchCommission(final ProfitSharingRecord sharingRecord) {
        final Map<String, Object> receiver = new LinkedHashMap<>();
        receiver.put("type", "MERCHANT_ID");
        receiver.put("receiver_account", properties.getMerchantId());
        receiver.put("amount", cents(sharingRecord.getAmount()));
        receiver.put("description", "Online Stone platform commission");
        receiver.put("receiver_name", sensitiveDataEncryptor.encrypt(properties.getPlatformMerchantName()));

        final Map<String, Object> request = baseRequest(sharingRecord);
        request.put("appid", properties.getAppId());
        request.put("receivers", List.of(receiver));
        request.put("finish", true);
        try {
            final Map<?, ?> response = httpClient.post(
                    jsonHeaders(),
                    properties.getApiBaseUrl() + "/v3/ecommerce/profitsharing/orders",
                    jsonBody(request),
                    Map.class
            ).getServiceResponse();
            return status(response);
        } catch (JsonProcessingException exception) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Unable to prepare profit sharing");
        } catch (RuntimeException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "WeChat Pay profit-sharing request failed");
        }
    }

    private WechatProfitSharingStatus finishWithoutCommission(final ProfitSharingRecord sharingRecord) {
        final Map<String, Object> request = baseRequest(sharingRecord);
        request.put("description", "Online Stone settlement release");
        try {
            final Map<?, ?> response = httpClient.post(
                    jsonHeaders(),
                    properties.getApiBaseUrl() + "/v3/ecommerce/profitsharing/finish-order",
                    jsonBody(request),
                    Map.class
            ).getServiceResponse();
            return new WechatProfitSharingStatus(
                    requiredString(response, "order_id"),
                    "PROCESSING",
                    "PENDING",
                    null
            );
        } catch (JsonProcessingException exception) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Unable to prepare settlement release");
        } catch (RuntimeException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "WeChat Pay settlement release failed");
        }
    }

    private Map<String, Object> baseRequest(final ProfitSharingRecord sharingRecord) {
        final Map<String, Object> request = new LinkedHashMap<>();
        request.put("sub_mchid", subMerchantId(sharingRecord));
        request.put("transaction_id", sharingRecord.getProviderTransactionId());
        request.put("out_order_no", sharingRecord.getSharingReference());
        return request;
    }

    private WechatProfitSharingStatus status(final Map<?, ?> response) {
        final String orderStatus = requiredString(response, "status");
        final Object receivers = response.get("receivers");
        String receiverResult = "PENDING";
        String failureReason = null;
        if (receivers instanceof List<?> values && !values.isEmpty() && values.get(0) instanceof Map<?, ?> receiver) {
            receiverResult = requiredString(receiver, "result");
            failureReason = optionalString(receiver, "fail_reason");
        } else if ("FINISHED".equalsIgnoreCase(orderStatus)) {
            receiverResult = "SUCCESS";
        }
        return new WechatProfitSharingStatus(
                requiredString(response, "order_id"),
                orderStatus,
                receiverResult,
                failureReason
        );
    }

    private HttpHeaders jsonHeaders() {
        final HttpHeaders headers = new HttpHeaders();
        headers.addHeader("Accept", "application/json");
        headers.addHeader("Wechatpay-Serial", properties.getWechatPayPublicKeyId());
        return headers;
    }

    private JsonRequestBody jsonBody(final Map<String, Object> request) throws JsonProcessingException {
        return new JsonRequestBody.Builder()
                .body(objectMapper.writeValueAsString(request))
                .build();
    }

    private String subMerchantId(final ProfitSharingRecord sharingRecord) {
        final Merchant merchant = sharingRecord.getMerchantOrderGroup().getMerchant();
        if (merchant.getWechatSubMerchantId() == null || merchant.getWechatSubMerchantId().isBlank()) {
            throw new IllegalStateException("merchant has no WeChat Pay sub-merchant ID");
        }
        return merchant.getWechatSubMerchantId();
    }

    private String requiredString(final Map<?, ?> values, final String key) {
        final String value = optionalString(values, key);
        if (value == null) {
            throw new IllegalArgumentException("missing WeChat Pay field: " + key);
        }
        return value;
    }

    private String optionalString(final Map<?, ?> values, final String key) {
        final Object value = values.get(key);
        return value instanceof String text && !text.isBlank() ? text : null;
    }

    private long cents(final BigDecimal amount) {
        return amount.setScale(2, RoundingMode.HALF_UP).movePointRight(2).longValueExact();
    }

    private String encode(final String value) {
        return URLEncoder.encode(value, StandardCharsets.UTF_8);
    }
}
