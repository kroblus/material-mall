package ru.kroblus.my_mall.api;

import io.swagger.v3.oas.annotations.responses.ApiResponse;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import ru.kroblus.my_mall.dto.MerchantDTO;
import ru.kroblus.my_mall.service.MerchantService;
import ru.kroblus.my_mall.dto.request.ReviewStatusUpdateRequest;


@RestController
@RequestMapping(value = "/api/merchants", produces = MediaType.APPLICATION_JSON_VALUE)
public class MerchantApi {

    private final MerchantService merchantService;

    public MerchantApi(final MerchantService merchantService) {
        this.merchantService = merchantService;
    }

    @GetMapping
    public ResponseEntity<List<MerchantDTO>> getAllMerchants() {
        return ResponseEntity.ok(merchantService.findAll());
    }

    @GetMapping("/{merchantId}")
    public ResponseEntity<MerchantDTO> getMerchant(
            @PathVariable(name = "merchantId") final Integer merchantId) {
        return ResponseEntity.ok(merchantService.get(merchantId));
    }

    @GetMapping("/user/{userId}")
    public ResponseEntity<MerchantDTO> getMerchantByUser(
            @PathVariable(name = "userId") final Integer userId) {
        return ResponseEntity.ok(merchantService.getByUser(userId));
    }

    @PostMapping
    @ApiResponse(responseCode = "201")
    public ResponseEntity<Integer> createMerchant(
            @RequestBody @Valid final MerchantDTO merchantDTO) {
        final Integer createdMerchantId = merchantService.create(merchantDTO);
        return new ResponseEntity<>(createdMerchantId, HttpStatus.CREATED);
    }

    @PutMapping("/{merchantId}")
    public ResponseEntity<Integer> updateMerchant(
            @PathVariable(name = "merchantId") final Integer merchantId,
            @RequestBody @Valid final MerchantDTO merchantDTO) {
        merchantService.update(merchantId, merchantDTO);
        return ResponseEntity.ok(merchantId);
    }

    @PutMapping("/{merchantId}/status")
    public ResponseEntity<Integer> updateMerchantStatus(
            @PathVariable(name = "merchantId") final Integer merchantId,
            @RequestBody final ReviewStatusUpdateRequest statusUpdateRequest) {
        merchantService.updateStatus(merchantId, statusUpdateRequest.getStatus(), statusUpdateRequest.getReviewNote());
        return ResponseEntity.ok(merchantId);
    }

    @DeleteMapping("/{merchantId}")
    @ApiResponse(responseCode = "204")
    public ResponseEntity<Void> deleteMerchant(
            @PathVariable(name = "merchantId") final Integer merchantId) {
        merchantService.delete(merchantId);
        return ResponseEntity.noContent().build();
    }

}
