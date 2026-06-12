package ru.kroblus.my_mall.service.engagement;

import java.time.OffsetDateTime;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ru.kroblus.my_mall.dto.response.ProductViewDTO;
import ru.kroblus.my_mall.entity.AppUser;
import ru.kroblus.my_mall.entity.Merchant;
import ru.kroblus.my_mall.entity.Product;
import ru.kroblus.my_mall.entity.ProductFavorite;
import ru.kroblus.my_mall.entity.ProductHistory;
import ru.kroblus.my_mall.exception.NotFoundException;
import ru.kroblus.my_mall.repository.ProductFavoriteRepository;
import ru.kroblus.my_mall.repository.ProductHistoryRepository;
import ru.kroblus.my_mall.repository.ProductRepository;
import ru.kroblus.my_mall.repository.UserRepository;

@Service
public class UserProductActivityService {

    private final UserRepository userRepository;
    private final ProductRepository productRepository;
    private final ProductFavoriteRepository favoriteRepository;
    private final ProductHistoryRepository historyRepository;

    public UserProductActivityService(final UserRepository userRepository,
            final ProductRepository productRepository,
            final ProductFavoriteRepository favoriteRepository,
            final ProductHistoryRepository historyRepository) {
        this.userRepository = userRepository;
        this.productRepository = productRepository;
        this.favoriteRepository = favoriteRepository;
        this.historyRepository = historyRepository;
    }

    @Transactional(readOnly = true)
    public List<ProductViewDTO> getFavorites(final Integer userId) {
        final AppUser user = resolveUser(userId);
        return favoriteRepository.findAllByUserOrderByCreatedAtDesc(user).stream()
                .map(ProductFavorite::getProduct)
                .filter(this::isPubliclyAvailable)
                .map(this::mapToView)
                .toList();
    }

    @Transactional
    public ProductViewDTO addFavorite(final Integer userId, final Integer productId) {
        final AppUser user = resolveUser(userId);
        final Product product = resolveProduct(productId);
        ProductFavorite favorite = favoriteRepository.findFirstByUserAndProduct(user, product);
        if (favorite == null) {
            favorite = new ProductFavorite();
            favorite.setUser(user);
            favorite.setProduct(product);
            favorite.setCreatedAt(OffsetDateTime.now());
            favoriteRepository.save(favorite);
        }
        return mapToView(product);
    }

    @Transactional
    public void removeFavorite(final Integer userId, final Integer productId) {
        favoriteRepository.deleteByUserAndProduct(resolveUser(userId), resolveProduct(productId));
    }

    @Transactional(readOnly = true)
    public List<ProductViewDTO> getHistory(final Integer userId) {
        final AppUser user = resolveUser(userId);
        return historyRepository.findAllByUserOrderByViewedAtDesc(user).stream()
                .map(ProductHistory::getProduct)
                .filter(this::isPubliclyAvailable)
                .map(this::mapToView)
                .toList();
    }

    @Transactional
    public ProductViewDTO recordHistory(final Integer userId, final Integer productId) {
        final AppUser user = resolveUser(userId);
        final Product product = resolveProduct(productId);
        ProductHistory history = historyRepository.findFirstByUserAndProduct(user, product);
        if (history == null) {
            history = new ProductHistory();
            history.setUser(user);
            history.setProduct(product);
        }
        history.setViewedAt(OffsetDateTime.now());
        historyRepository.save(history);
        return mapToView(product);
    }

    @Transactional
    public void removeHistory(final Integer userId, final Integer productId) {
        historyRepository.deleteByUserAndProduct(resolveUser(userId), resolveProduct(productId));
    }

    @Transactional
    public void clearHistory(final Integer userId) {
        historyRepository.deleteAllByUser(resolveUser(userId));
    }

    private AppUser resolveUser(final Integer userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new NotFoundException("user not found"));
    }

    private Product resolveProduct(final Integer productId) {
        return productRepository.findById(productId)
                .orElseThrow(() -> new NotFoundException("product not found"));
    }

    private boolean isPubliclyAvailable(final Product product) {
        return product != null
                && "Approved".equalsIgnoreCase(product.getProductStatus())
                && isMerchantApproved(product.getMerchant());
    }

    private boolean isMerchantApproved(final Merchant merchant) {
        return merchant == null || "Approved".equalsIgnoreCase(merchant.getShopStatus());
    }

    private ProductViewDTO mapToView(final Product product) {
        final Merchant merchant = product.getMerchant();
        return new ProductViewDTO(
                product.getProductId(),
                product.getProductName(),
                product.getDescription(),
                product.getPrice(),
                product.getStockQuantity(),
                product.getSales(),
                product.getProductStatus(),
                product.getProductImageUrl(),
                product.getCategory() == null ? null : product.getCategory().getCategoryId(),
                product.getCategory() == null ? null : product.getCategory().getCategoryName(),
                merchant == null ? null : merchant.getMerchantId(),
                merchant == null ? null : merchant.getShopName(),
                merchant == null ? null : merchant.getShopStatus(),
                merchant == null ? null : merchant.getPaymentOnboardingStatus(),
                canMerchantCheckout(merchant),
                product.getSubmittedAt(),
                product.getReviewedAt(),
                product.getReviewNote()
        );
    }

    private boolean canMerchantCheckout(final Merchant merchant) {
        return merchant != null
                && "COMPLETED".equalsIgnoreCase(merchant.getPaymentOnboardingStatus())
                && merchant.getWechatSubMerchantId() != null
                && !merchant.getWechatSubMerchantId().isBlank();
    }

}
