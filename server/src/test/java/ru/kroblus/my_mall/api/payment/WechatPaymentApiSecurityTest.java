package ru.kroblus.my_mall.api.payment;

import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.test.web.servlet.MockMvc;
import ru.kroblus.my_mall.config.SecurityConfig;
import ru.kroblus.my_mall.dto.response.PaymentAttemptDTO;
import ru.kroblus.my_mall.service.payment.WechatPaymentService;

@WebMvcTest(controllers = WechatPaymentApi.class)
@Import(SecurityConfig.class)
class WechatPaymentApiSecurityTest {

    @Autowired private MockMvc mockMvc;

    @MockBean private WechatPaymentService wechatPaymentService;

    @Test
    void authenticatedBuyerCanCancelOwnPendingPaymentAttempt() throws Exception {
        when(wechatPaymentService.cancelPendingAttempt("buyer@example.com", "payment-ref"))
                .thenReturn(new PaymentAttemptDTO(
                        "payment-ref",
                        "WECHAT",
                        "NATIVE",
                        WechatPaymentService.STATUS_CANCELLED,
                        new BigDecimal("72.00"),
                        null,
                        OffsetDateTime.parse("2026-06-06T12:15:30Z"),
                        null
                ));

        mockMvc.perform(post("/api/me/payments/payment-ref/cancel")
                        .with(user("buyer@example.com"))
                        .with(csrf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.paymentReference").value("payment-ref"))
                .andExpect(jsonPath("$.status").value(WechatPaymentService.STATUS_CANCELLED));

        verify(wechatPaymentService).cancelPendingAttempt("buyer@example.com", "payment-ref");
    }

    @Test
    void cancelPaymentRequiresBrowserCsrfToken() throws Exception {
        mockMvc.perform(post("/api/me/payments/payment-ref/cancel")
                        .with(user("buyer@example.com")))
                .andExpect(status().isForbidden());

        verify(wechatPaymentService, never()).cancelPendingAttempt(
                anyString(),
                anyString()
        );
    }

    @Test
    void authenticatedBuyerCanCompleteDemoPaymentAttempt() throws Exception {
        when(wechatPaymentService.completeDemoPayment("buyer@example.com", "payment-ref"))
                .thenReturn(new PaymentAttemptDTO(
                        "payment-ref",
                        "WECHAT",
                        "NATIVE",
                        WechatPaymentService.STATUS_PAID,
                        new BigDecimal("72.00"),
                        null,
                        OffsetDateTime.parse("2026-06-06T12:15:30Z"),
                        OffsetDateTime.parse("2026-06-06T12:16:30Z")
                ));

        mockMvc.perform(post("/api/me/payments/payment-ref/demo-complete")
                        .with(user("buyer@example.com"))
                        .with(csrf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.paymentReference").value("payment-ref"))
                .andExpect(jsonPath("$.status").value(WechatPaymentService.STATUS_PAID));

        verify(wechatPaymentService).completeDemoPayment("buyer@example.com", "payment-ref");
    }

    @Test
    void demoPaymentCompletionRequiresBrowserCsrfToken() throws Exception {
        mockMvc.perform(post("/api/me/payments/payment-ref/demo-complete")
                        .with(user("buyer@example.com")))
                .andExpect(status().isForbidden());

        verify(wechatPaymentService, never()).completeDemoPayment(
                anyString(),
                anyString()
        );
    }
}
