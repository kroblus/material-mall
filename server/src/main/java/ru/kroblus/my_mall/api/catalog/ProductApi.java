package ru.kroblus.my_mall.api.catalog;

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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import ru.kroblus.my_mall.dto.ProductDTO;
import ru.kroblus.my_mall.dto.response.ProductViewDTO;
import ru.kroblus.my_mall.service.catalog.ProductService;
import ru.kroblus.my_mall.exception.ReferencedException;
import ru.kroblus.my_mall.exception.ReferencedWarning;
import ru.kroblus.my_mall.security.RequestAuthorization;


@RestController
@RequestMapping(value = "/api/products", produces = MediaType.APPLICATION_JSON_VALUE)
public class ProductApi {

    private final ProductService productsService;
    private final RequestAuthorization requestAuthorization;

    public ProductApi(final ProductService productsService, final RequestAuthorization requestAuthorization) {
        this.productsService = productsService;
        this.requestAuthorization = requestAuthorization;
    }

    @GetMapping
    @PreAuthorize("@requestAuthorization.canUseOptionalUser(#userId)")
    public ResponseEntity<List<ProductViewDTO>> getAllProductViews(
            @RequestParam(name = "status", required = false) final String status,
            @RequestParam(name = "merchantId", required = false) final Integer merchantId,
            @RequestParam(name = "userId", required = false) final Integer userId) {
        return ResponseEntity.ok(productsService.findViews(status, merchantId, userId));
    }

    @GetMapping("/{productId}")
    public ResponseEntity<ProductViewDTO> getProductView(
            @PathVariable(name = "productId") final Integer productId) {
        return ResponseEntity.ok(productsService.getView(productId));
    }

    @PostMapping
    @PreAuthorize("@requestAuthorization.canCreateProduct(#productsDTO.merchant)")
    @ApiResponse(responseCode = "201")
    public ResponseEntity<Integer> createProducts(
            @RequestBody @Valid final ProductDTO productsDTO) {
        final Integer createdProductId = productsService.create(productsDTO);
        return new ResponseEntity<>(createdProductId, HttpStatus.CREATED);
    }

    @PutMapping("/{productId}")
    @PreAuthorize("@requestAuthorization.canManageProduct(#productId)")
    public ResponseEntity<Integer> updateProducts(
            @PathVariable(name = "productId") final Integer productId,
            @RequestBody @Valid final ProductDTO productsDTO) {
        if (!requestAuthorization.isAdmin()) {
            final ProductDTO currentProduct = productsService.get(productId);
            productsDTO.setMerchant(currentProduct.getMerchant());
            productsDTO.setProductStatus(currentProduct.getProductStatus());
            productsDTO.setSubmittedAt(currentProduct.getSubmittedAt());
            productsDTO.setReviewedAt(currentProduct.getReviewedAt());
            productsDTO.setReviewNote(currentProduct.getReviewNote());
        }
        productsService.update(productId, productsDTO);
        return ResponseEntity.ok(productId);
    }

    @DeleteMapping("/{productId}")
    @PreAuthorize("@requestAuthorization.canManageProduct(#productId)")
    @ApiResponse(responseCode = "204")
    public ResponseEntity<Void> deleteProducts(
            @PathVariable(name = "productId") final Integer productId) {
        final ReferencedWarning referencedWarning = productsService.getReferencedWarning(productId);
        if (referencedWarning != null) {
            throw new ReferencedException(referencedWarning);
        }
        productsService.delete(productId);
        return ResponseEntity.noContent().build();
    }

}
