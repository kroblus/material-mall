package ru.kroblus.my_mall.api.engagement;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import ru.kroblus.my_mall.config.SecurityConfig;
import ru.kroblus.my_mall.dto.ProductReviewDTO;
import ru.kroblus.my_mall.security.RequestAuthorization;
import ru.kroblus.my_mall.service.engagement.ProductReviewService;

@WebMvcTest(controllers = ProductReviewApi.class)
@Import(SecurityConfig.class)
class ProductReviewApiSecurityTest {

    @Autowired private MockMvc mockMvc;

    @MockBean private ProductReviewService productReviewService;
    @MockBean(name = "requestAuthorization") private RequestAuthorization requestAuthorization;

    @Test
    void genericProductReviewCreateEndpointIsNotExposed() throws Exception {
        mockMvc.perform(post("/api/product-reviews")
                        .with(user("buyer@example.com").roles("USER"))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "product": 31,
                                  "user": 7,
                                  "rating": 5,
                                  "reviewText": "Worth buying."
                                }
                                """))
                .andExpect(status().isMethodNotAllowed());
    }

    @Test
    void productReviewCreateUsesAuthenticatedSessionIdentity() throws Exception {
        mockMvc.perform(post("/api/products/31/reviews")
                        .with(user("buyer@example.com").roles("USER"))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "user": 99,
                                  "rating": 5,
                                  "reviewText": "Worth buying."
                                }
                                """))
                .andExpect(status().isCreated());

        verify(productReviewService).createForProduct(
                eq(31),
                any(ProductReviewDTO.class),
                eq("buyer@example.com")
        );
    }
}
