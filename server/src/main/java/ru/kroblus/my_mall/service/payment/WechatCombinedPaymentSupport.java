package ru.kroblus.my_mall.service.payment;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Collectors;
import ru.kroblus.my_mall.entity.Merchant;
import ru.kroblus.my_mall.entity.PaymentAttempt;

final class WechatCombinedPaymentSupport {

    private WechatCombinedPaymentSupport() {
    }

    static String merchantTradeNumber(final PaymentAttempt paymentAttempt, final Merchant merchant) {
        final String paymentReference = paymentAttempt.getPaymentReference();
        if (paymentReference == null || paymentReference.length() < 20) {
            throw new IllegalArgumentException("payment reference must contain at least 20 characters");
        }
        return paymentReference.substring(0, 20)
                + String.format("M%010d", merchant.getMerchantId());
    }

    static WechatCombinedPaymentStatus paymentStatus(final Map<?, ?> transaction) {
        final List<?> subOrders = requiredList(transaction, "sub_orders");
        final List<Map<?, ?>> subOrderMaps = subOrders.stream()
                .map(WechatCombinedPaymentSupport::requiredSubOrder)
                .toList();
        final List<String> tradeStates = subOrderMaps.stream()
                .map(subOrder -> requiredString(subOrder, "trade_state").toUpperCase(Locale.ROOT))
                .distinct()
                .sorted()
                .toList();
        if (tradeStates.size() == 1 && "SUCCESS".equals(tradeStates.get(0))) {
            final List<WechatSubOrderTransaction> transactions = subOrderMaps.stream()
                    .map(subOrder -> new WechatSubOrderTransaction(
                            requiredString(subOrder, "sub_mchid"),
                            requiredString(subOrder, "transaction_id")
                    ))
                    .toList();
            final List<String> transactionIds = transactions.stream()
                    .map(WechatSubOrderTransaction::providerTransactionId)
                    .sorted()
                    .toList();
            return new WechatCombinedPaymentStatus(
                    "SUCCESS",
                    digestTransactionIds(transactionIds),
                    transactions
            );
        }
        if (tradeStates.size() == 1 && "CLOSED".equals(tradeStates.get(0))) {
            return WechatCombinedPaymentStatus.closed();
        }
        return new WechatCombinedPaymentStatus(String.join(",", tradeStates), null, List.of());
    }

    static String requiredString(final Map<?, ?> values, final String key) {
        final Object value = values.get(key);
        if (!(value instanceof String text) || text.isBlank()) {
            throw new IllegalArgumentException("missing WeChat Pay field: " + key);
        }
        return text;
    }

    private static Map<?, ?> requiredSubOrder(final Object value) {
        if (!(value instanceof Map<?, ?> map)) {
            throw new IllegalArgumentException("missing WeChat Pay sub-order");
        }
        return map;
    }

    private static List<?> requiredList(final Map<?, ?> values, final String key) {
        final Object value = values.get(key);
        if (!(value instanceof List<?> list) || list.isEmpty()) {
            throw new IllegalArgumentException("missing WeChat Pay field: " + key);
        }
        return list;
    }

    private static String digestTransactionIds(final List<String> transactionIds) {
        try {
            final MessageDigest digest = MessageDigest.getInstance("SHA-256");
            final byte[] bytes = digest.digest(
                    transactionIds.stream().collect(Collectors.joining(",")).getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(bytes);
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("SHA-256 is unavailable", exception);
        }
    }
}
