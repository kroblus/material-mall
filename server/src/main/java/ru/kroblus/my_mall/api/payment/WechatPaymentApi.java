package ru.kroblus.my_mall.api.payment;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import ru.kroblus.my_mall.dto.request.WechatPaymentRequest;
import ru.kroblus.my_mall.dto.response.PaymentAttemptDTO;
import ru.kroblus.my_mall.service.payment.WechatPaymentService;

@RestController
@RequestMapping(value = "/api/me/payments", produces = MediaType.APPLICATION_JSON_VALUE)
public class WechatPaymentApi {

    private final WechatPaymentService wechatPaymentService;

    public WechatPaymentApi(final WechatPaymentService wechatPaymentService) {
        this.wechatPaymentService = wechatPaymentService;
    }

    @PostMapping("/wechat")
    public ResponseEntity<PaymentAttemptDTO> createWechatPayment(
            @RequestBody(required = false) final WechatPaymentRequest request,
            final Authentication authentication,
            final HttpServletRequest httpServletRequest) {
        return new ResponseEntity<>(
                wechatPaymentService.create(
                        authentication.getName(),
                        request == null ? null : request.getChannel(),
                        request == null ? null : request.getShippingAddress(),
                        request == null ? null : request.getCartItemIds(),
                        httpServletRequest.getRemoteAddr()),
                HttpStatus.CREATED
        );
    }

    @GetMapping("/{paymentReference}")
    public ResponseEntity<PaymentAttemptDTO> getPayment(
            @PathVariable final String paymentReference,
            final Authentication authentication) {
        return ResponseEntity.ok(wechatPaymentService.get(authentication.getName(), paymentReference));
    }

    @PostMapping("/{paymentReference}/cancel")
    public ResponseEntity<PaymentAttemptDTO> cancelPayment(
            @PathVariable final String paymentReference,
            final Authentication authentication) {
        return ResponseEntity.ok(wechatPaymentService.cancelPendingAttempt(authentication.getName(), paymentReference));
    }

    @PostMapping("/{paymentReference}/demo-complete")
    public ResponseEntity<PaymentAttemptDTO> completeDemoPayment(
            @PathVariable final String paymentReference,
            final Authentication authentication) {
        return ResponseEntity.ok(wechatPaymentService.completeDemoPayment(authentication.getName(), paymentReference));
    }
}
