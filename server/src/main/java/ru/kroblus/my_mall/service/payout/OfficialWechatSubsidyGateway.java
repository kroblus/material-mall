package ru.kroblus.my_mall.service.payout;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.wechat.pay.java.core.http.HttpClient;
import com.wechat.pay.java.core.http.HttpHeaders;
import com.wechat.pay.java.core.http.JsonRequestBody;
import java.math.RoundingMode;
import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;
import ru.kroblus.my_mall.config.WechatPayProperties;
import ru.kroblus.my_mall.entity.PlatformSubsidyRecord;

@Component
@ConditionalOnProperty(prefix = "app.wechat-pay", name = "enabled", havingValue = "true")
public class OfficialWechatSubsidyGateway implements WechatSubsidyGateway {

    private final HttpClient httpClient;
    private final ObjectMapper objectMapper;
    private final WechatPayProperties properties;

    public OfficialWechatSubsidyGateway(
            final HttpClient httpClient,
            final ObjectMapper objectMapper,
            final WechatPayProperties properties) {
        this.httpClient = httpClient;
        this.objectMapper = objectMapper;
        this.properties = properties;
    }

    @Override
    public WechatSubsidyStatus dispatch(final PlatformSubsidyRecord subsidyRecord) {
        final Map<String, Object> request = new LinkedHashMap<>();
        request.put("sub_mchid", subsidyRecord.getMerchantOrderGroup().getMerchant().getWechatSubMerchantId());
        request.put("transaction_id", subsidyRecord.getProviderTransactionId());
        request.put("amount", subsidyRecord.getAmount().setScale(2, RoundingMode.HALF_UP)
                .movePointRight(2).longValueExact());
        request.put("description", "Online Stone platform coupon subsidy");
        request.put("out_subsidy_no", subsidyRecord.getSubsidyReference());
        try {
            final Map<?, ?> response = httpClient.post(
                    jsonHeaders(),
                    properties.getApiBaseUrl() + "/v3/ecommerce/subsidies/create",
                    jsonBody(request),
                    Map.class
            ).getServiceResponse();
            return new WechatSubsidyStatus(
                    requiredString(response, "subsidy_id"),
                    requiredString(response, "result")
            );
        } catch (JsonProcessingException exception) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Unable to prepare subsidy request");
        } catch (RuntimeException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "WeChat Pay subsidy request failed");
        }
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

    private String requiredString(final Map<?, ?> values, final String key) {
        final Object value = values.get(key);
        if (!(value instanceof String text) || text.isBlank()) {
            throw new IllegalArgumentException("missing WeChat Pay field: " + key);
        }
        return text;
    }
}
