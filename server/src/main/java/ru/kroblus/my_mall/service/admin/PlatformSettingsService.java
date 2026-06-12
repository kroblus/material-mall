package ru.kroblus.my_mall.service.admin;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import ru.kroblus.my_mall.entity.PlatformSetting;
import ru.kroblus.my_mall.repository.PlatformSettingRepository;

@Service
public class PlatformSettingsService {

    private static final String COMMISSION_RATE_KEY = "commission-rate";
    private static final BigDecimal DEFAULT_COMMISSION_RATE = new BigDecimal("0.10");
    private static final BigDecimal MAX_COMMISSION_RATE = new BigDecimal("0.30");

    private final PlatformSettingRepository platformSettingRepository;

    public PlatformSettingsService(final PlatformSettingRepository platformSettingRepository) {
        this.platformSettingRepository = platformSettingRepository;
    }

    public BigDecimal getCommissionRate() {
        final PlatformSetting setting = platformSettingRepository.findFirstBySettingKey(COMMISSION_RATE_KEY);
        return setting == null ? DEFAULT_COMMISSION_RATE : new BigDecimal(setting.getSettingValue());
    }

    public BigDecimal updateCommissionRate(final BigDecimal commissionRate) {
        if (commissionRate == null
                || commissionRate.compareTo(BigDecimal.ZERO) < 0
                || commissionRate.compareTo(MAX_COMMISSION_RATE) > 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "commission rate must be between 0 and 0.30"
            );
        }
        PlatformSetting setting = platformSettingRepository.findFirstBySettingKey(COMMISSION_RATE_KEY);
        if (setting == null) {
            setting = new PlatformSetting();
            setting.setSettingKey(COMMISSION_RATE_KEY);
        }
        setting.setSettingValue(commissionRate.stripTrailingZeros().toPlainString());
        setting.setUpdatedAt(OffsetDateTime.now());
        platformSettingRepository.save(setting);
        return getCommissionRate();
    }
}
