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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import ru.kroblus.my_mall.dto.ProductDTO;
import ru.kroblus.my_mall.dto.response.ProductViewDTO;
import ru.kroblus.my_mall.service.ProductService;
import ru.kroblus.my_mall.exception.ReferencedException;
import ru.kroblus.my_mall.exception.ReferencedWarning;


@RestController
@RequestMapping(value = "/api/products", produces = MediaType.APPLICATION_JSON_VALUE)
public class ProductApi {

    private final ProductService productsService;

    public ProductApi(final ProductService productsService) {
        this.productsService = productsService;
    }

    @GetMapping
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
    @ApiResponse(responseCode = "201")
    public ResponseEntity<Integer> createProducts(
            @RequestBody @Valid final ProductDTO productsDTO) {
        final Integer createdProductId = productsService.create(productsDTO);
        return new ResponseEntity<>(createdProductId, HttpStatus.CREATED);
    }

    @PutMapping("/{productId}")
    public ResponseEntity<Integer> updateProducts(
            @PathVariable(name = "productId") final Integer productId,
            @RequestBody @Valid final ProductDTO productsDTO) {
        productsService.update(productId, productsDTO);
        return ResponseEntity.ok(productId);
    }

    @DeleteMapping("/{productId}")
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
