package ru.kroblus.my_mall.api.engagement;

import io.swagger.v3.oas.annotations.responses.ApiResponse;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import ru.kroblus.my_mall.dto.ProductReviewDTO;
import ru.kroblus.my_mall.dto.response.ReviewEligibilityDTO;
import ru.kroblus.my_mall.service.engagement.ProductReviewService;


@RestController
@RequestMapping(produces = MediaType.APPLICATION_JSON_VALUE)
public class ProductReviewApi {

    private final ProductReviewService userReviewsService;

    public ProductReviewApi(final ProductReviewService userReviewsService) {
        this.userReviewsService = userReviewsService;
    }

    @GetMapping("/api/product-reviews")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<ProductReviewDTO>> getAllUserReviewss(
            @RequestParam(name = "keyword", required = false) final String keyword,
            @RequestParam(name = "productId", required = false) final Integer productId,
            @RequestParam(name = "userId", required = false) final Integer userId,
            @RequestParam(name = "rating", required = false) final Integer rating) {
        return ResponseEntity.ok(userReviewsService.search(keyword, productId, userId, rating));
    }

    @GetMapping("/api/product-reviews/{reviewId}")
    public ResponseEntity<ProductReviewDTO> getUserReviews(
            @PathVariable(name = "reviewId") final Integer reviewId) {
        return ResponseEntity.ok(userReviewsService.get(reviewId));
    }

    @GetMapping("/api/products/{productId}/reviews")
    public ResponseEntity<List<ProductReviewDTO>> getProductReviews(
            @PathVariable(name = "productId") final Integer productId) {
        return ResponseEntity.ok(userReviewsService.findByProduct(productId));
    }

    @GetMapping("/api/products/{productId}/reviews/eligibility")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ReviewEligibilityDTO> getReviewEligibility(
            @PathVariable(name = "productId") final Integer productId,
            final Authentication authentication) {
        return ResponseEntity.ok(userReviewsService.getEligibility(productId, authentication.getName()));
    }

    @PostMapping("/api/products/{productId}/reviews")
    @PreAuthorize("hasRole('USER')")
    @ApiResponse(responseCode = "201")
    public ResponseEntity<Integer> createProductReview(
            @PathVariable(name = "productId") final Integer productId,
            @RequestBody @Valid final ProductReviewDTO userReviewsDTO,
            final Authentication authentication) {
        final Integer createdReviewId = userReviewsService.createForProduct(
                productId, userReviewsDTO, authentication.getName());
        return new ResponseEntity<>(createdReviewId, HttpStatus.CREATED);
    }

    @PutMapping("/api/product-reviews/{reviewId}")
    @PreAuthorize("@requestAuthorization.canManageReview(#reviewId)")
    public ResponseEntity<Integer> updateUserReviews(
            @PathVariable(name = "reviewId") final Integer reviewId,
            @RequestBody @Valid final ProductReviewDTO userReviewsDTO) {
        userReviewsService.update(reviewId, userReviewsDTO);
        return ResponseEntity.ok(reviewId);
    }

    @DeleteMapping("/api/product-reviews/{reviewId}")
    @PreAuthorize("@requestAuthorization.canManageReview(#reviewId)")
    @ApiResponse(responseCode = "204")
    public ResponseEntity<Void> deleteUserReviews(
            @PathVariable(name = "reviewId") final Integer reviewId) {
        userReviewsService.delete(reviewId);
        return ResponseEntity.noContent().build();
    }

}
