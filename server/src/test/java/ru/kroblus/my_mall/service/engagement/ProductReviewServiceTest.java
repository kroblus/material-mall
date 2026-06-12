package ru.kroblus.my_mall.service.engagement;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import ru.kroblus.my_mall.dto.ProductReviewDTO;
import ru.kroblus.my_mall.entity.AppUser;
import ru.kroblus.my_mall.entity.Product;
import ru.kroblus.my_mall.entity.ProductReview;
import ru.kroblus.my_mall.repository.OrderItemRepository;
import ru.kroblus.my_mall.repository.ProductRepository;
import ru.kroblus.my_mall.repository.ProductReviewRepository;
import ru.kroblus.my_mall.repository.UserRepository;

@ExtendWith(MockitoExtension.class)
class ProductReviewServiceTest {

    @Mock private ProductReviewRepository productReviewRepository;
    @Mock private ProductRepository productRepository;
    @Mock private UserRepository userRepository;
    @Mock private OrderItemRepository orderItemRepository;

    @InjectMocks private ProductReviewService productReviewService;

    @Test
    void productReviewCreationUsesSessionUserInsteadOfPayloadUserId() {
        final AppUser sessionUser = user(7, "buyer@example.com");
        final AppUser payloadUser = user(99, "other@example.com");
        final Product product = product(31);
        final ProductReviewDTO request = new ProductReviewDTO();
        request.setRating(5);
        request.setReviewText("Worth buying.");
        request.setUser(payloadUser.getUserId());

        when(userRepository.findByEmail(sessionUser.getEmail())).thenReturn(sessionUser);
        when(productRepository.findById(product.getProductId())).thenReturn(Optional.of(product));
        when(orderItemRepository.existsPurchasedProduct(sessionUser, product)).thenReturn(true);
        final ArgumentCaptor<ProductReview> reviewCaptor = ArgumentCaptor.forClass(ProductReview.class);
        when(productReviewRepository.save(reviewCaptor.capture())).thenAnswer(invocation -> {
            final ProductReview saved = invocation.getArgument(0, ProductReview.class);
            saved.setReviewId(501);
            return saved;
        });

        final Integer reviewId = productReviewService.createForProduct(
                product.getProductId(),
                request,
                sessionUser.getEmail()
        );

        assertThat(reviewId).isEqualTo(501);
        assertThat(reviewCaptor.getValue().getUser().getUserId()).isEqualTo(sessionUser.getUserId());
        assertThat(reviewCaptor.getValue().getProduct().getProductId()).isEqualTo(product.getProductId());
        verify(userRepository, never()).findById(payloadUser.getUserId());
    }

    @Test
    void productReviewUpdateDoesNotChangeExistingProductOrUser() {
        final AppUser originalUser = user(7, "buyer@example.com");
        final Product originalProduct = product(31);
        final ProductReview existingReview = new ProductReview();
        existingReview.setReviewId(501);
        existingReview.setProduct(originalProduct);
        existingReview.setUser(originalUser);
        existingReview.setRating(3);
        existingReview.setReviewText("Old text");

        final ProductReviewDTO request = new ProductReviewDTO();
        request.setRating(4);
        request.setReviewText("Updated text");
        request.setProduct(999);
        request.setUser(99);

        when(productReviewRepository.findById(existingReview.getReviewId())).thenReturn(Optional.of(existingReview));
        final ArgumentCaptor<ProductReview> reviewCaptor = ArgumentCaptor.forClass(ProductReview.class);
        when(productReviewRepository.save(reviewCaptor.capture())).thenAnswer(invocation -> invocation.getArgument(0));

        productReviewService.update(existingReview.getReviewId(), request);

        final ProductReview savedReview = reviewCaptor.getValue();
        assertThat(savedReview.getRating()).isEqualTo(4);
        assertThat(savedReview.getReviewText()).isEqualTo("Updated text");
        assertThat(savedReview.getUser().getUserId()).isEqualTo(originalUser.getUserId());
        assertThat(savedReview.getProduct().getProductId()).isEqualTo(originalProduct.getProductId());
        verify(userRepository, never()).findById(99);
        verify(productRepository, never()).findById(999);
    }

    private AppUser user(final Integer userId, final String email) {
        final AppUser user = new AppUser();
        user.setUserId(userId);
        user.setEmail(email);
        return user;
    }

    private Product product(final Integer productId) {
        final Product product = new Product();
        product.setProductId(productId);
        product.setProductName("Test product");
        return product;
    }
}
