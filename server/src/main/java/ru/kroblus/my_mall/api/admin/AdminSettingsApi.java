package ru.kroblus.my_mall.api.admin;

import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import ru.kroblus.my_mall.dto.response.CommissionRateDTO;
import ru.kroblus.my_mall.service.admin.PlatformSettingsService;

@RestController
@RequestMapping(value = "/api/admin/settings", produces = MediaType.APPLICATION_JSON_VALUE)
@PreAuthorize("hasRole('ADMIN')")
public class AdminSettingsApi {

    private final PlatformSettingsService platformSettingsService;

    public AdminSettingsApi(final PlatformSettingsService platformSettingsService) {
        this.platformSettingsService = platformSettingsService;
    }

    @GetMapping("/commission-rate")
    public ResponseEntity<CommissionRateDTO> getCommissionRate() {
        return ResponseEntity.ok(new CommissionRateDTO(platformSettingsService.getCommissionRate()));
    }

    @PutMapping("/commission-rate")
    public ResponseEntity<CommissionRateDTO> updateCommissionRate(
            @RequestBody final CommissionRateDTO request) {
        return ResponseEntity.ok(new CommissionRateDTO(
                platformSettingsService.updateCommissionRate(request.getCommissionRate())
        ));
    }
}
