package ru.kroblus.my_mall.api.merchant;

import io.swagger.v3.oas.annotations.responses.ApiResponse;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import ru.kroblus.my_mall.dto.MerchantDTO;
import ru.kroblus.my_mall.service.merchant.MerchantService;
import ru.kroblus.my_mall.dto.request.ReviewStatusUpdateRequest;
import ru.kroblus.my_mall.dto.request.StatusUpdateRequest;
import ru.kroblus.my_mall.security.RequestAuthorization;


@RestController
@RequestMapping(value = "/api/merchants", produces = MediaType.APPLICATION_JSON_VALUE)
public class MerchantApi {

    private final MerchantService merchantService;
    private final RequestAuthorization requestAuthorization;

    public MerchantApi(final MerchantService merchantService, final RequestAuthorization requestAuthorization) {
        this.merchantService = merchantService;
        this.requestAuthorization = requestAuthorization;
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<MerchantDTO>> getAllMerchants() {
        return ResponseEntity.ok(merchantService.findAll());
    }

    @GetMapping("/{merchantId}")
    public ResponseEntity<MerchantDTO> getMerchant(
            @PathVariable(name = "merchantId") final Integer merchantId) {
        return ResponseEntity.ok(merchantService.get(merchantId));
    }

    @GetMapping("/user/{userId}")
    @PreAuthorize("@requestAuthorization.canReadMerchantByUser(#userId)")
    public ResponseEntity<MerchantDTO> getMerchantByUser(
            @PathVariable(name = "userId") final Integer userId) {
        return ResponseEntity.ok(merchantService.getByUser(userId));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    @ApiResponse(responseCode = "201")
    public ResponseEntity<Integer> createMerchant(
            @RequestBody @Valid final MerchantDTO merchantDTO) {
        final Integer createdMerchantId = merchantService.create(merchantDTO);
        return new ResponseEntity<>(createdMerchantId, HttpStatus.CREATED);
    }

    @PutMapping("/{merchantId}")
    @PreAuthorize("@requestAuthorization.canManageMerchant(#merchantId)")
    public ResponseEntity<Integer> updateMerchant(
            @PathVariable(name = "merchantId") final Integer merchantId,
            @RequestBody @Valid final MerchantDTO merchantDTO) {
        if (!requestAuthorization.isAdmin()) {
            final MerchantDTO currentMerchant = merchantService.get(merchantId);
            merchantDTO.setShopStatus(currentMerchant.getShopStatus());
            merchantDTO.setSubmittedAt(currentMerchant.getSubmittedAt());
            merchantDTO.setReviewedAt(currentMerchant.getReviewedAt());
            merchantDTO.setReviewNote(currentMerchant.getReviewNote());
            merchantDTO.setPaymentOnboardingStatus(currentMerchant.getPaymentOnboardingStatus());
            merchantDTO.setWechatSubMerchantId(currentMerchant.getWechatSubMerchantId());
            merchantDTO.setUser(currentMerchant.getUser());
        }
        merchantService.update(merchantId, merchantDTO);
        return ResponseEntity.ok(merchantId);
    }

    @PutMapping("/{merchantId}/status")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Integer> updateMerchantStatus(
            @PathVariable(name = "merchantId") final Integer merchantId,
            @RequestBody final ReviewStatusUpdateRequest statusUpdateRequest) {
        merchantService.updateStatus(merchantId, statusUpdateRequest.getStatus(), statusUpdateRequest.getReviewNote());
        return ResponseEntity.ok(merchantId);
    }

    @PutMapping("/{merchantId}/payment-onboarding-status")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Integer> updatePaymentOnboardingStatus(
            @PathVariable(name = "merchantId") final Integer merchantId,
            @RequestBody final StatusUpdateRequest statusUpdateRequest) {
        merchantService.updatePaymentOnboardingStatus(
                merchantId,
                statusUpdateRequest.getStatus(),
                statusUpdateRequest.getWechatSubMerchantId());
        return ResponseEntity.ok(merchantId);
    }

    @DeleteMapping("/{merchantId}")
    @PreAuthorize("hasRole('ADMIN')")
    @ApiResponse(responseCode = "204")
    public ResponseEntity<Void> deleteMerchant(
            @PathVariable(name = "merchantId") final Integer merchantId) {
        merchantService.delete(merchantId);
        return ResponseEntity.noContent().build();
    }

}
