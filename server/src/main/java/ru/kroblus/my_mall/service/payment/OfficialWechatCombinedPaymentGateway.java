package ru.kroblus.my_mall.service.payment;

import ru.kroblus.my_mall.service.commerce.CouponService;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.wechat.pay.java.core.exception.ServiceException;
import com.wechat.pay.java.core.http.HttpClient;
import com.wechat.pay.java.core.http.HttpHeaders;
import com.wechat.pay.java.core.http.JsonRequestBody;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;
import ru.kroblus.my_mall.config.WechatPayProperties;
import ru.kroblus.my_mall.dto.response.CheckoutQuoteDTO;
import ru.kroblus.my_mall.entity.CartItem;
import ru.kroblus.my_mall.entity.Merchant;
import ru.kroblus.my_mall.entity.PaymentAttempt;
import ru.kroblus.my_mall.entity.PaymentAttemptItem;

@Component
@ConditionalOnProperty(prefix = "app.wechat-pay", name = "enabled", havingValue = "true")
public class OfficialWechatCombinedPaymentGateway implements WechatCombinedPaymentGateway {

    private static final String CURRENCY = "CNY";
    private static final String NATIVE = "NATIVE";
    private static final String H5 = "H5";
    private final HttpClient httpClient;
    private final ObjectMapper objectMapper;
    private final WechatPayProperties properties;

    public OfficialWechatCombinedPaymentGateway(
            final HttpClient httpClient,
            final ObjectMapper objectMapper,
            final WechatPayProperties properties) {
        this.httpClient = httpClient;
        this.objectMapper = objectMapper;
        this.properties = properties;
    }

    @Override
    public String createCheckoutUrl(
            final PaymentAttempt paymentAttempt,
            final List<CartItem> cartItems,
            final CheckoutQuoteDTO quote,
            final WechatPayClientContext clientContext) {
        final List<MerchantPaymentGroup> groups = merchantGroups(cartItems, quote);
        if (groups.size() > 50) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "WeChat Pay supports at most 50 store orders");
        }
        final String clientIp = requireClientIp(clientContext);
        final String channel = paymentAttempt.getChannel();
        final Map<String, Object> request = new LinkedHashMap<>();
        request.put("combine_appid", properties.getAppId());
        request.put("combine_out_trade_no", paymentAttempt.getPaymentReference());
        request.put("combine_mchid", properties.getMerchantId());
        request.put("scene_info", sceneInfo(channel, clientIp));
        request.put("sub_orders", groups.stream()
                .map(group -> subOrder(paymentAttempt, group))
                .toList());
        request.put("time_expire", DateTimeFormatter.ISO_OFFSET_DATE_TIME.format(paymentAttempt.getExpiresAt()));
        request.put("notify_url", properties.getNotifyUrl());

        try {
            final Map<?, ?> response = httpClient.post(
                    jsonHeaders(),
                    properties.getApiBaseUrl() + "/v3/combine-transactions/" + channel.toLowerCase(),
                    jsonBody(request),
                    Map.class
            ).getServiceResponse();
            final Object checkoutUrl = response.get(NATIVE.equals(channel) ? "code_url" : "h5_url");
            if (!(checkoutUrl instanceof String value) || value.isBlank()) {
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "WeChat Pay returned no checkout URL");
            }
            return value;
        } catch (JsonProcessingException exception) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Unable to prepare WeChat Pay request");
        } catch (ResponseStatusException exception) {
            throw exception;
        } catch (RuntimeException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "WeChat Pay checkout request failed");
        }
    }

    @Override
    public WechatCombinedPaymentStatus query(final PaymentAttempt paymentAttempt) {
        try {
            final Map<?, ?> response = httpClient.get(
                    jsonHeaders(),
                    combineOrderUrl(paymentAttempt),
                    Map.class
            ).getServiceResponse();
            return WechatCombinedPaymentSupport.paymentStatus(response);
        } catch (ServiceException exception) {
            if ("ORDER_CLOSED".equals(exception.getErrorCode())) {
                return WechatCombinedPaymentStatus.closed();
            }
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "WeChat Pay query request failed");
        } catch (IllegalArgumentException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "WeChat Pay query response is invalid");
        } catch (RuntimeException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "WeChat Pay query request failed");
        }
    }

    @Override
    public void close(
            final PaymentAttempt paymentAttempt,
            final List<PaymentAttemptItem> paymentAttemptItems) {
        final Map<String, Object> request = new LinkedHashMap<>();
        request.put("combine_appid", properties.getAppId());
        request.put("sub_orders", closeSubOrders(paymentAttempt, paymentAttemptItems));
        try {
            httpClient.post(
                    jsonHeaders(),
                    combineOrderUrl(paymentAttempt) + "/close",
                    jsonBody(request),
                    Void.class
            );
        } catch (ServiceException exception) {
            if (!"ORDER_CLOSED".equals(exception.getErrorCode())) {
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "WeChat Pay close request failed");
            }
        } catch (JsonProcessingException exception) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Unable to prepare WeChat Pay request");
        } catch (RuntimeException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "WeChat Pay close request failed");
        }
    }

    private List<MerchantPaymentGroup> merchantGroups(
            final List<CartItem> cartItems,
            final CheckoutQuoteDTO quote) {
        final Map<Integer, MerchantPaymentGroup> groups = new LinkedHashMap<>();
        cartItems.forEach(item -> {
            final Merchant merchant = item.getProduct().getMerchant();
            final MerchantPaymentGroup group = groups.computeIfAbsent(
                    merchant.getMerchantId(),
                    ignored -> new MerchantPaymentGroup(merchant)
            );
            group.items().add(item);
            group.addSubtotal(item.getProduct().getPrice().multiply(BigDecimal.valueOf(item.getQuantity())));
        });
        quote.getAppliedCoupons().stream()
                .filter(coupon -> CouponService.SCOPE_MERCHANT.equals(coupon.getScope()))
                .forEach(coupon -> {
                    final MerchantPaymentGroup group = groups.get(coupon.getMerchantId());
                    if (group != null) {
                        group.addMerchantDiscount(coupon.getDiscount());
                    }
                });
        allocatePlatformDiscount(groups, quote.getPlatformDiscount());
        return new ArrayList<>(groups.values());
    }

    private void allocatePlatformDiscount(
            final Map<Integer, MerchantPaymentGroup> groups,
            final BigDecimal platformDiscount) {
        final BigDecimal discount = money(platformDiscount);
        final BigDecimal totalBeforePlatform = groups.values().stream()
                .map(MerchantPaymentGroup::amountBeforePlatformDiscount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal allocated = BigDecimal.ZERO.setScale(2);
        int index = 0;
        for (final MerchantPaymentGroup group : groups.values()) {
            index++;
            final BigDecimal remaining = discount.subtract(allocated).max(BigDecimal.ZERO);
            final BigDecimal allocation = index == groups.size()
                    ? remaining.min(group.amountBeforePlatformDiscount())
                    : proportional(discount, group.amountBeforePlatformDiscount(), totalBeforePlatform)
                            .min(remaining)
                            .min(group.amountBeforePlatformDiscount())
                            .max(BigDecimal.ZERO);
            group.setPlatformDiscount(allocation);
            allocated = allocated.add(allocation);
        }
    }

    private Map<String, Object> sceneInfo(final String channel, final String clientIp) {
        final Map<String, Object> sceneInfo = new LinkedHashMap<>();
        sceneInfo.put("payer_client_ip", clientIp);
        sceneInfo.put("device_id", properties.getDeviceId());
        if (H5.equals(channel)) {
            sceneInfo.put("h5_info", Map.of(
                    "type", "Wap",
                    "app_name", "Online Stone",
                    "app_url", properties.getStorefrontUrl()
            ));
        }
        return sceneInfo;
    }

    private Map<String, Object> subOrder(
            final PaymentAttempt paymentAttempt,
            final MerchantPaymentGroup group) {
        final long amountInCents = cents(group.customerPaidAmount());
        if (amountInCents <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "WeChat Pay store order amount must be positive"
            );
        }
        final Map<String, Object> subOrder = new LinkedHashMap<>();
        subOrder.put("mchid", properties.getMerchantId());
        subOrder.put("attach", "payment=" + paymentAttempt.getPaymentReference()
                + ";merchant=" + group.merchant().getMerchantId());
        subOrder.put("amount", Map.of("total_amount", amountInCents, "currency", CURRENCY));
        subOrder.put(
                "out_trade_no",
                WechatCombinedPaymentSupport.merchantTradeNumber(paymentAttempt, group.merchant()));
        subOrder.put("sub_mchid", group.merchant().getWechatSubMerchantId());
        subOrder.put("description", description(group.items()));
        subOrder.put("settle_info", settleInfo(group));
        return subOrder;
    }

    private Map<String, Object> settleInfo(final MerchantPaymentGroup group) {
        final Map<String, Object> settleInfo = new LinkedHashMap<>();
        settleInfo.put("profit_sharing", true);
        final long subsidyAmount = cents(group.platformDiscount());
        if (subsidyAmount > 0) {
            settleInfo.put("subsidy_amount", subsidyAmount);
        }
        return settleInfo;
    }

    private List<Map<String, Object>> closeSubOrders(
            final PaymentAttempt paymentAttempt,
            final List<PaymentAttemptItem> paymentAttemptItems) {
        final Map<Integer, Merchant> merchants = new LinkedHashMap<>();
        paymentAttemptItems.forEach(item -> {
            final Merchant merchant = item.getMerchant();
            if (merchant == null) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "WeChat payment item has no merchant");
            }
            merchants.putIfAbsent(merchant.getMerchantId(), merchant);
        });
        if (merchants.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "WeChat payment attempt has no item snapshot");
        }
        return merchants.values().stream()
                .map(merchant -> Map.<String, Object>of(
                        "mchid", properties.getMerchantId(),
                        "out_trade_no", WechatCombinedPaymentSupport.merchantTradeNumber(paymentAttempt, merchant),
                        "sub_mchid", merchant.getWechatSubMerchantId()
                ))
                .toList();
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

    private String combineOrderUrl(final PaymentAttempt paymentAttempt) {
        return properties.getApiBaseUrl()
                + "/v3/combine-transactions/out-trade-no/"
                + paymentAttempt.getPaymentReference();
    }

    private String description(final List<CartItem> items) {
        final String value = "Online Stone - " + items.stream()
                .map(item -> item.getProduct().getProductName())
                .distinct()
                .collect(Collectors.joining(", "));
        return value.length() <= 127 ? value : value.substring(0, 127);
    }

    private String requireClientIp(final WechatPayClientContext clientContext) {
        if (clientContext == null || clientContext.payerClientIp() == null
                || clientContext.payerClientIp().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "payer client IP is required");
        }
        return clientContext.payerClientIp();
    }

    private long cents(final BigDecimal amount) {
        return money(amount).movePointRight(2).longValueExact();
    }

    private BigDecimal proportional(
            final BigDecimal amount,
            final BigDecimal merchantAmount,
            final BigDecimal totalAmount) {
        if (totalAmount.compareTo(BigDecimal.ZERO) == 0) {
            return BigDecimal.ZERO.setScale(2);
        }
        return money(amount.multiply(merchantAmount).divide(totalAmount, 8, RoundingMode.HALF_UP));
    }

    private BigDecimal money(final BigDecimal value) {
        return value.setScale(2, RoundingMode.HALF_UP);
    }

    private static final class MerchantPaymentGroup {

        private final Merchant merchant;
        private final List<CartItem> items = new ArrayList<>();
        private BigDecimal subtotal = BigDecimal.ZERO;
        private BigDecimal merchantDiscount = BigDecimal.ZERO;
        private BigDecimal platformDiscount = BigDecimal.ZERO;

        private MerchantPaymentGroup(final Merchant merchant) {
            this.merchant = merchant;
        }

        private Merchant merchant() {
            return merchant;
        }

        private List<CartItem> items() {
            return items;
        }

        private void addSubtotal(final BigDecimal amount) {
            subtotal = subtotal.add(amount);
        }

        private void addMerchantDiscount(final BigDecimal amount) {
            merchantDiscount = merchantDiscount.add(amount);
        }

        private void setPlatformDiscount(final BigDecimal amount) {
            platformDiscount = amount;
        }

        private BigDecimal amountBeforePlatformDiscount() {
            return subtotal.subtract(merchantDiscount).max(BigDecimal.ZERO);
        }

        private BigDecimal customerPaidAmount() {
            return amountBeforePlatformDiscount().subtract(platformDiscount).max(BigDecimal.ZERO);
        }

        private BigDecimal platformDiscount() {
            return platformDiscount;
        }
    }
}
