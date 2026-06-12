package ru.kroblus.my_mall.config;

import static org.mockito.Mockito.verify;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import ru.kroblus.my_mall.api.payment.WechatPaymentNotificationApi;
import ru.kroblus.my_mall.service.payment.WechatPaymentNotificationInboxService;

@WebMvcTest(controllers = {
        WechatPaymentNotificationApi.class
})
@Import({
        SecurityConfig.class,
        SecurityConfigMockMvcTest.ProtectedMutationApi.class,
        SecurityConfigMockMvcTest.AdminRouteApi.class,
        SecurityConfigMockMvcTest.MerchantRouteApi.class
})
@TestPropertySource(properties = "app.security.allowed-origins=https://shop.example.com")
class SecurityConfigMockMvcTest {

    @Autowired private MockMvc mockMvc;
    @MockBean private WechatPaymentNotificationInboxService notificationInboxService;

    @Test
    void wechatNotificationIsPublicAndDoesNotRequireBrowserCsrfToken() throws Exception {
        mockMvc.perform(post("/api/payments/wechat/notify")
                        .contentType(MediaType.APPLICATION_JSON)
                        .header("Wechatpay-Timestamp", "timestamp")
                        .header("Wechatpay-Nonce", "nonce")
                        .header("Wechatpay-Signature", "signature")
                        .header("Wechatpay-Serial", "serial")
                        .content("{}"))
                .andExpect(status().isNoContent());

        verify(notificationInboxService).acceptVerified("timestamp", "nonce", "signature", "serial", "{}");
    }

    @Test
    void authenticatedBrowserMutationStillRequiresCsrfToken() throws Exception {
        mockMvc.perform(post("/api/test/protected").with(user("buyer@example.com")))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/test/protected")
                        .with(user("buyer@example.com"))
                        .with(csrf()))
                .andExpect(status().isNoContent());
    }

    @Test
    void corsAllowsConfiguredStorefrontOrigin() throws Exception {
        mockMvc.perform(options("/api/test/protected")
                        .header(HttpHeaders.ORIGIN, "https://shop.example.com")
                        .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "POST"))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, "https://shop.example.com"));
    }

    @Test
    void corsRejectsUnknownOrigin() throws Exception {
        mockMvc.perform(options("/api/test/protected")
                        .header(HttpHeaders.ORIGIN, "https://unexpected.example.com")
                        .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "POST"))
                .andExpect(status().isForbidden())
                .andExpect(header().doesNotExist(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN));
    }

    @Test
    void adminRoutesRequireAdminRoleAcrossSingularAndLegacyPrefixes() throws Exception {
        mockMvc.perform(get("/api/admin/payments")
                        .with(user("buyer@example.com").roles("USER")))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/admins")
                        .with(user("merchant@example.com").roles("MERCHANT")))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/admin/payments")
                        .with(user("admin@example.com").roles("ADMIN")))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/admins")
                        .with(user("admin@example.com").roles("ADMIN")))
                .andExpect(status().isNoContent());
    }

    @Test
    void merchantRoutesRequireMerchantRole() throws Exception {
        mockMvc.perform(get("/api/merchant/settlements")
                        .with(user("buyer@example.com").roles("USER")))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/merchant/settlements")
                        .with(user("merchant@example.com").roles("MERCHANT")))
                .andExpect(status().isNoContent());
    }

    @Test
    void legacyUserScopedCommerceRoutesAreNotBusinessEntryPoints() throws Exception {
        mockMvc.perform(get("/api/users/7/cart")
                        .with(user("buyer@example.com").roles("USER")))
                .andExpect(status().isNotFound());

        mockMvc.perform(get("/api/users/7/orders")
                        .with(user("buyer@example.com").roles("USER")))
                .andExpect(status().isNotFound());

        mockMvc.perform(get("/api/users/7/favorites")
                        .with(user("buyer@example.com").roles("USER")))
                .andExpect(status().isNotFound());

        mockMvc.perform(get("/api/users/7/history")
                        .with(user("buyer@example.com").roles("USER")))
                .andExpect(status().isNotFound());
    }

    @RestController
    static class ProtectedMutationApi {

        @PostMapping("/api/test/protected")
        @ResponseStatus(HttpStatus.NO_CONTENT)
        public void mutate() {
        }
    }

    @RestController
    static class AdminRouteApi {

        @GetMapping({"/api/admin/payments", "/api/admins"})
        @ResponseStatus(HttpStatus.NO_CONTENT)
        public void getAdminResource() {
        }
    }

    @RestController
    static class MerchantRouteApi {

        @GetMapping("/api/merchant/settlements")
        @ResponseStatus(HttpStatus.NO_CONTENT)
        public void getMerchantResource() {
        }
    }
}
