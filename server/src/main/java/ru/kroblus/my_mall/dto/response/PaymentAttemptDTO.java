package ru.kroblus.my_mall.dto.response;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public class PaymentAttemptDTO {
    private String paymentReference;
    private String provider;
    private String channel;
    private String status;
    private BigDecimal amount;
    private String checkoutUrl;
    private OffsetDateTime expiresAt;
    private OffsetDateTime paidAt;
}
