package ru.kroblus.my_mall.service.engagement;

import java.util.List;
import java.time.OffsetDateTime;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import ru.kroblus.my_mall.entity.Product;
import ru.kroblus.my_mall.entity.ProductReview;
import ru.kroblus.my_mall.entity.AppUser;
import ru.kroblus.my_mall.dto.ProductReviewDTO;
import ru.kroblus.my_mall.dto.response.ReviewEligibilityDTO;
import ru.kroblus.my_mall.repository.OrderItemRepository;
import ru.kroblus.my_mall.repository.ProductRepository;
import ru.kroblus.my_mall.repository.ProductReviewRepository;
import ru.kroblus.my_mall.repository.UserRepository;
import ru.kroblus.my_mall.exception.NotFoundException;


@Service
public class ProductReviewService {

    private final ProductReviewRepository userReviewsRepository;
    private final ProductRepository productsRepository;
    private final UserRepository usersRepository;
    private final OrderItemRepository orderItemRepository;

    public ProductReviewService(final ProductReviewRepository userReviewsRepository,
            final ProductRepository productsRepository, final UserRepository usersRepository,
            final OrderItemRepository orderItemRepository) {
        this.userReviewsRepository = userReviewsRepository;
        this.productsRepository = productsRepository;
        this.usersRepository = usersRepository;
        this.orderItemRepository = orderItemRepository;
    }

    @Transactional(readOnly = true)
    public List<ProductReviewDTO> findAll() {
        return search(null, null, null, null);
    }

    @Transactional(readOnly = true)
    public List<ProductReviewDTO> search(final String keyword, final Integer productId,
            final Integer userId, final Integer rating) {
        final String normalizedKeyword = keyword == null ? "" : keyword.trim().toLowerCase();
        return userReviewsRepository.findAll(Sort.by("reviewDate").descending()).stream()
                .filter(review -> productId == null
                        || review.getProduct() != null && productId.equals(review.getProduct().getProductId()))
                .filter(review -> userId == null
                        || review.getUser() != null && userId.equals(review.getUser().getUserId()))
                .filter(review -> rating == null || rating.equals(review.getRating()))
                .filter(review -> normalizedKeyword.isBlank() || matchesKeyword(review, normalizedKeyword))
                .map(userReviews -> mapToDTO(userReviews, new ProductReviewDTO()))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ProductReviewDTO> findByProduct(final Integer productId) {
        final Product product = productsRepository.findById(productId)
                .orElseThrow(() -> new NotFoundException("product not found"));
        return userReviewsRepository.findAllByProductOrderByReviewDateDesc(product).stream()
                .map(userReviews -> mapToDTO(userReviews, new ProductReviewDTO()))
                .toList();
    }

    @Transactional(readOnly = true)
    public ProductReviewDTO get(final Integer reviewId) {
        return userReviewsRepository.findById(reviewId)
                .map(userReviews -> mapToDTO(userReviews, new ProductReviewDTO()))
                .orElseThrow(NotFoundException::new);
    }

    @Transactional(readOnly = true)
    public ReviewEligibilityDTO getEligibility(final Integer productId, final String email) {
        if (email == null || email.isBlank()) {
            return new ReviewEligibilityDTO(false, "loginRequired");
        }
        final Product product = productsRepository.findById(productId)
                .orElseThrow(() -> new NotFoundException("product not found"));
        final AppUser user = usersRepository.findByEmail(email);
        if (user == null) {
            throw new NotFoundException("user not found");
        }
        if (userReviewsRepository.findFirstByProductAndUser(product, user) != null) {
            return new ReviewEligibilityDTO(false, "alreadyReviewed");
        }
        if (!orderItemRepository.existsPurchasedProduct(user, product)) {
            return new ReviewEligibilityDTO(false, "notPurchased");
        }
        return new ReviewEligibilityDTO(true, "eligible");
    }

    @Transactional
    public Integer createForProduct(final Integer productId, final ProductReviewDTO userReviewsDTO,
            final String email) {
        final AppUser user = usersRepository.findByEmail(email);
        if (user == null) {
            throw new NotFoundException("user not found");
        }
        final Product product = productsRepository.findById(productId)
                .orElseThrow(() -> new NotFoundException("product not found"));
        requirePurchased(user, product);
        requireUniqueReview(product, user, null);

        final ProductReview userReviews = new ProductReview();
        mapMutableFields(userReviewsDTO, userReviews);
        userReviews.setProduct(product);
        userReviews.setUser(user);
        return userReviewsRepository.save(userReviews).getReviewId();
    }

    @Transactional
    public void update(final Integer reviewId, final ProductReviewDTO userReviewsDTO) {
        final ProductReview userReviews = userReviewsRepository.findById(reviewId)
                .orElseThrow(NotFoundException::new);
        mapMutableFields(userReviewsDTO, userReviews);
        userReviewsRepository.save(userReviews);
    }

    @Transactional
    public void delete(final Integer reviewId) {
        userReviewsRepository.deleteById(reviewId);
    }

    private ProductReviewDTO mapToDTO(final ProductReview userReviews,
            final ProductReviewDTO userReviewsDTO) {
        userReviewsDTO.setReviewId(userReviews.getReviewId());
        userReviewsDTO.setReviewText(userReviews.getReviewText());
        userReviewsDTO.setRating(userReviews.getRating());
        userReviewsDTO.setReviewDate(userReviews.getReviewDate());
        userReviewsDTO.setProduct(userReviews.getProduct() == null ? null : userReviews.getProduct().getProductId());
        userReviewsDTO.setUser(userReviews.getUser() == null ? null : userReviews.getUser().getUserId());
        userReviewsDTO.setProductName(userReviews.getProduct() == null ? null : userReviews.getProduct().getProductName());
        userReviewsDTO.setUserName(userReviews.getUser() == null ? null : getUserName(userReviews.getUser()));
        userReviewsDTO.setUserEmail(userReviews.getUser() == null ? null : userReviews.getUser().getEmail());
        return userReviewsDTO;
    }

    private ProductReview mapMutableFields(final ProductReviewDTO userReviewsDTO,
            final ProductReview userReviews) {
        userReviews.setReviewText(userReviewsDTO.getReviewText());
        userReviews.setRating(userReviewsDTO.getRating());
        userReviews.setReviewDate(userReviewsDTO.getReviewDate() == null ? OffsetDateTime.now() : userReviewsDTO.getReviewDate());
        return userReviews;
    }

    private void requirePurchased(final AppUser user, final Product product) {
        if (user == null || product == null || !orderItemRepository.existsPurchasedProduct(user, product)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only buyers can review this product");
        }
    }

    private void requireUniqueReview(final Product product, final AppUser user, final Integer currentReviewId) {
        final ProductReview existing = product == null || user == null
                ? null
                : userReviewsRepository.findFirstByProductAndUser(product, user);
        if (existing != null && !existing.getReviewId().equals(currentReviewId)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "You have already reviewed this product");
        }
    }

    private boolean matchesKeyword(final ProductReview review, final String keyword) {
        return contains(review.getReviewText(), keyword)
                || review.getProduct() != null && contains(review.getProduct().getProductName(), keyword)
                || review.getUser() != null && contains(getUserName(review.getUser()), keyword)
                || review.getUser() != null && contains(review.getUser().getEmail(), keyword);
    }

    private boolean contains(final String value, final String keyword) {
        return value != null && value.toLowerCase().contains(keyword);
    }

    private String getUserName(final AppUser user) {
        final String name = ((user.getFirstName() == null ? "" : user.getFirstName()) + " "
                + (user.getLastName() == null ? "" : user.getLastName())).trim();
        return name.isBlank() ? user.getEmail() : name;
    }

}
