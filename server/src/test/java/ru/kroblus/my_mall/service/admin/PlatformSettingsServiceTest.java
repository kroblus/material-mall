package ru.kroblus.my_mall.service.admin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.server.ResponseStatusException;
import ru.kroblus.my_mall.entity.PlatformSetting;
import ru.kroblus.my_mall.repository.PlatformSettingRepository;

@ExtendWith(MockitoExtension.class)
class PlatformSettingsServiceTest {

    @Mock private PlatformSettingRepository platformSettingRepository;

    @InjectMocks private PlatformSettingsService platformSettingsService;

    @Test
    void defaultCommissionRateIsTenPercent() {
        assertThat(platformSettingsService.getCommissionRate()).isEqualByComparingTo("0.10");
    }

    @Test
    void commissionRateMustStayWithinThirtyPercent() {
        assertThatThrownBy(() -> platformSettingsService.updateCommissionRate(new BigDecimal("0.31")))
                .isInstanceOf(ResponseStatusException.class);
    }

    @Test
    void acceptedCommissionRateIsPersisted() {
        when(platformSettingRepository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));
        when(platformSettingRepository.findFirstBySettingKey("commission-rate"))
                .thenReturn(null)
                .thenReturn(setting("0.25"));

        assertThat(platformSettingsService.updateCommissionRate(new BigDecimal("0.25")))
                .isEqualByComparingTo("0.25");
    }

    private PlatformSetting setting(final String value) {
        final PlatformSetting setting = new PlatformSetting();
        setting.setSettingValue(value);
        return setting;
    }
}
