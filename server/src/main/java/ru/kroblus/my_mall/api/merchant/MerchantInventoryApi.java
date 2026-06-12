package ru.kroblus.my_mall.api.merchant;

import java.util.List;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import ru.kroblus.my_mall.dto.ProductDTO;
import ru.kroblus.my_mall.service.catalog.ProductService;

@RestController
@RequestMapping(value = "/api/merchant/inventory-alerts", produces = MediaType.APPLICATION_JSON_VALUE)
@PreAuthorize("hasRole('MERCHANT')")
public class MerchantInventoryApi {

    private final ProductService productService;

    public MerchantInventoryApi(final ProductService productService) {
        this.productService = productService;
    }

    @GetMapping
    public ResponseEntity<List<ProductDTO>> getInventoryAlerts(final Authentication authentication) {
        return ResponseEntity.ok(productService.findLowStockForMerchant(authentication.getName()));
    }
}
