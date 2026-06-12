package ru.kroblus.my_mall.api.delivery;

import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.test.web.servlet.MockMvc;
import ru.kroblus.my_mall.config.SecurityConfig;
import ru.kroblus.my_mall.dto.response.DeliveryLocationPointDTO;
import ru.kroblus.my_mall.dto.response.DeliveryTrackingDTO;
import ru.kroblus.my_mall.security.RequestAuthorization;
import ru.kroblus.my_mall.service.delivery.DeliveryService;
import ru.kroblus.my_mall.service.delivery.DeliveryTrackingService;

@WebMvcTest(controllers = DeliveryPackageApi.class)
@Import(SecurityConfig.class)
class DeliveryPackageApiSecurityTest {

    @Autowired private MockMvc mockMvc;

    @MockBean private DeliveryService deliveryService;
    @MockBean private DeliveryTrackingService deliveryTrackingService;
    @MockBean(name = "requestAuthorization") private RequestAuthorization requestAuthorization;

    @Test
    void authorizedSessionCanReadPreciseTracking() throws Exception {
        final DeliveryLocationPointDTO location = new DeliveryLocationPointDTO(
                44,
                new BigDecimal("31.2304000"),
                new BigDecimal("121.4737000"),
                8.5,
                DeliveryTrackingService.MODE_GPS,
                OffsetDateTime.parse("2026-06-05T10:15:30Z")
        );
        when(requestAuthorization.canViewDeliveryTracking(31)).thenReturn(true);
        when(deliveryTrackingService.getPackageTracking(31)).thenReturn(new DeliveryTrackingDTO(
                31,
                9,
                "Drew Driver",
                true,
                DeliveryTrackingService.MODE_GPS,
                OffsetDateTime.parse("2026-06-05T10:00:00Z"),
                null,
                location,
                List.of(location)
        ));

        mockMvc.perform(get("/api/delivery-packages/31/tracking")
                        .with(user("buyer@example.com")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.deliveryPackageId").value(31))
                .andExpect(jsonPath("$.latestLocation.deliveryLocationPointId").value(44))
                .andExpect(jsonPath("$.locations.length()").value(1));

        verify(deliveryTrackingService).getPackageTracking(31);
    }

    @Test
    void merchantSessionCannotReadPreciseTrackingForMerchantPackage() throws Exception {
        when(requestAuthorization.canViewDeliveryTracking(31)).thenReturn(false);

        mockMvc.perform(get("/api/delivery-packages/31/tracking")
                        .with(user("merchant@example.com").roles("MERCHANT")))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ACCESS_DENIED"));

        verify(deliveryTrackingService, never()).getPackageTracking(31);
    }
}
