package ru.kroblus.my_mall.service.catalog;

import ru.kroblus.my_mall.service.notification.NotificationService;
import java.util.List;
import java.time.OffsetDateTime;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import ru.kroblus.my_mall.entity.CartItem;
import ru.kroblus.my_mall.entity.Category;
import ru.kroblus.my_mall.entity.Merchant;
import ru.kroblus.my_mall.entity.OrderItem;
import ru.kroblus.my_mall.entity.Product;
import ru.kroblus.my_mall.entity.AppUser;
import ru.kroblus.my_mall.entity.ProductReview;
import ru.kroblus.my_mall.dto.ProductDTO;
import ru.kroblus.my_mall.dto.response.ProductViewDTO;
import ru.kroblus.my_mall.repository.CartItemRepository;
import ru.kroblus.my_mall.repository.CategoryRepository;
import ru.kroblus.my_mall.repository.MerchantRepository;
import ru.kroblus.my_mall.repository.OrderItemRepository;
import ru.kroblus.my_mall.repository.ProductRepository;
import ru.kroblus.my_mall.repository.ProductFavoriteRepository;
import ru.kroblus.my_mall.repository.ProductHistoryRepository;
import ru.kroblus.my_mall.repository.UserRepository;
import ru.kroblus.my_mall.repository.ProductReviewRepository;
import ru.kroblus.my_mall.exception.NotFoundException;
import ru.kroblus.my_mall.exception.ReferencedWarning;


@Service
public class ProductService {

    private final ProductRepository productsRepository;
    private final CategoryRepository categoryRepository;
    private final MerchantRepository merchantRepository;
    private final UserRepository usersRepository;
    private final CartItemRepository cartItemsRepository;
    private final OrderItemRepository orderDetailRepository;
    private final ProductReviewRepository userReviewsRepository;
    private final ProductFavoriteRepository productFavoriteRepository;
    private final ProductHistoryRepository productHistoryRepository;
    private final NotificationService notificationService;

    public ProductService(final ProductRepository productsRepository,
            final CategoryRepository categoryRepository,
            final MerchantRepository merchantRepository,
            final UserRepository usersRepository,
            final CartItemRepository cartItemsRepository,
            final OrderItemRepository orderDetailRepository,
            final ProductReviewRepository userReviewsRepository,
            final ProductFavoriteRepository productFavoriteRepository,
            final ProductHistoryRepository productHistoryRepository,
            final NotificationService notificationService) {
        this.productsRepository = productsRepository;
        this.categoryRepository = categoryRepository;
        this.merchantRepository = merchantRepository;
        this.usersRepository = usersRepository;
        this.cartItemsRepository = cartItemsRepository;
        this.orderDetailRepository = orderDetailRepository;
        this.userReviewsRepository = userReviewsRepository;
        this.productFavoriteRepository = productFavoriteRepository;
        this.productHistoryRepository = productHistoryRepository;
        this.notificationService = notificationService;
    }

    public List<ProductDTO> findAll() {
        final List<Product> productses = productsRepository.findAll(Sort.by("productId"));
        return productses.stream()
                .map(products -> mapToDTO(products, new ProductDTO()))
                .toList();
    }

    public List<ProductDTO> findLowStockForMerchant(final String email) {
        final AppUser user = usersRepository.findByEmail(email);
        if (user == null) {
            throw new NotFoundException("user not found");
        }
        final Merchant merchant = merchantRepository.findFirstByUser(user);
        if (merchant == null) {
            throw new NotFoundException("merchant not found");
        }
        return productsRepository.findAll(Sort.by("productId")).stream()
                .filter(product -> product.getMerchant() != null
                        && merchant.getMerchantId().equals(product.getMerchant().getMerchantId()))
                .filter(product -> (product.getStockQuantity() == null ? 0 : product.getStockQuantity())
                        < (product.getLowStockThreshold() == null ? 10 : product.getLowStockThreshold()))
                .map(product -> mapToDTO(product, new ProductDTO()))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ProductViewDTO> findAllViews() {
        return findViews(null, null, null);
    }

    @Transactional(readOnly = true)
    public List<ProductViewDTO> findViews(final String status, final Integer merchantId, final Integer userId) {
        final Merchant merchant = resolveMerchant(merchantId, userId);
        return productsRepository.findAll(Sort.by("productId")).stream()
                .filter(product -> status == null || status.isBlank()
                        || status.equalsIgnoreCase(product.getProductStatus()))
                .filter(product -> !"Approved".equalsIgnoreCase(status) || merchant != null || isMerchantApproved(product.getMerchant()))
                .filter(product -> merchant == null || product.getMerchant() != null
                        && merchant.getMerchantId().equals(product.getMerchant().getMerchantId()))
                .map(this::mapToView)
                .toList();
    }

    @Transactional(readOnly = true)
    public ProductViewDTO getView(final Integer productId) {
        return productsRepository.findById(productId)
                .map(this::mapToView)
                .orElseThrow(NotFoundException::new);
    }

    public ProductDTO get(final Integer productId) {
        return productsRepository.findById(productId)
                .map(products -> mapToDTO(products, new ProductDTO()))
                .orElseThrow(NotFoundException::new);
    }

    public Integer create(final ProductDTO productsDTO) {
        final Product products = new Product();
        mapToEntity(productsDTO, products);
        requireApprovedMerchantForCreate(products.getMerchant());
        if (products.getSubmittedAt() == null) {
            products.setSubmittedAt(OffsetDateTime.now());
        }
        notificationService.notifyLowStockIfNeeded(products);
        return productsRepository.save(products).getProductId();
    }

    public void update(final Integer productId, final ProductDTO productsDTO) {
        final Product products = productsRepository.findById(productId)
                .orElseThrow(NotFoundException::new);
        final String previousStatus = products.getProductStatus();
        mapToEntity(productsDTO, products);
        requireApprovedMerchantForApproval(products);
        applyReviewDates(products);
        notificationService.notifyLowStockIfNeeded(products);
        if (!products.getProductStatus().equalsIgnoreCase(previousStatus)) {
            notificationService.create(
                    products.getMerchant() == null ? null : products.getMerchant().getUser(),
                    "PRODUCT_REVIEW",
                    "Product review updated",
                    products.getProductName() + " is now " + products.getProductStatus() + "."
            );
        }
        productsRepository.save(products);
    }

    public void delete(final Integer productId) {
        productsRepository.deleteById(productId);
    }

    private ProductDTO mapToDTO(final Product products, final ProductDTO productsDTO) {
        productsDTO.setProductId(products.getProductId());
        productsDTO.setProductImageUrl(products.getProductImageUrl());
        productsDTO.setProductName(products.getProductName());
        productsDTO.setDescription(products.getDescription());
        productsDTO.setPrice(products.getPrice());
        productsDTO.setStockQuantity(products.getStockQuantity());
        productsDTO.setLowStockThreshold(products.getLowStockThreshold());
        productsDTO.setSales(products.getSales());
        productsDTO.setProductStatus(products.getProductStatus());
        productsDTO.setSubmittedAt(products.getSubmittedAt());
        productsDTO.setReviewedAt(products.getReviewedAt());
        productsDTO.setReviewNote(products.getReviewNote());
        productsDTO.setCategory(products.getCategory() == null ? null : products.getCategory().getCategoryId());
        productsDTO.setMerchant(products.getMerchant() == null ? null : products.getMerchant().getMerchantId());
        return productsDTO;
    }

    private Product mapToEntity(final ProductDTO productsDTO, final Product products) {
        products.setProductImageUrl(productsDTO.getProductImageUrl());
        products.setProductName(productsDTO.getProductName());
        products.setDescription(productsDTO.getDescription());
        products.setPrice(productsDTO.getPrice());
        products.setStockQuantity(productsDTO.getStockQuantity());
        products.setLowStockThreshold(productsDTO.getLowStockThreshold() == null
                ? (products.getLowStockThreshold() == null ? 10 : products.getLowStockThreshold())
                : productsDTO.getLowStockThreshold());
        products.setSales(productsDTO.getSales());
        products.setProductStatus(productsDTO.getProductStatus());
        products.setSubmittedAt(productsDTO.getSubmittedAt());
        products.setReviewedAt(productsDTO.getReviewedAt());
        products.setReviewNote(productsDTO.getReviewNote());
        final Category category = productsDTO.getCategory() == null ? null : categoryRepository.findById(productsDTO.getCategory())
                .orElseThrow(() -> new NotFoundException("category not found"));
        products.setCategory(category);
        final Merchant merchant = productsDTO.getMerchant() == null ? null : merchantRepository.findById(productsDTO.getMerchant())
                .orElseThrow(() -> new NotFoundException("merchant not found"));
        products.setMerchant(merchant);
        return products;
    }

    private ProductViewDTO mapToView(final Product products) {
        final Merchant merchant = products.getMerchant();
        return new ProductViewDTO(
                products.getProductId(),
                products.getProductName(),
                products.getDescription(),
                products.getPrice(),
                products.getStockQuantity(),
                products.getSales(),
                products.getProductStatus(),
                products.getProductImageUrl(),
                products.getCategory() == null ? null : products.getCategory().getCategoryId(),
                products.getCategory() == null ? null : products.getCategory().getCategoryName(),
                merchant == null ? null : merchant.getMerchantId(),
                merchant == null ? null : merchant.getShopName(),
                merchant == null ? null : merchant.getShopStatus(),
                merchant == null ? null : merchant.getPaymentOnboardingStatus(),
                canMerchantCheckout(merchant),
                products.getSubmittedAt(),
                products.getReviewedAt(),
                products.getReviewNote()
        );
    }

    private void requireApprovedMerchantForCreate(final Merchant merchant) {
        if (merchant != null && !isMerchantApproved(merchant)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "merchant shop must be approved before publishing products"
            );
        }
    }

    private void requireApprovedMerchantForApproval(final Product products) {
        if ("Approved".equalsIgnoreCase(products.getProductStatus()) && !isMerchantApproved(products.getMerchant())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "product cannot be approved before the merchant shop is approved"
            );
        }
    }

    private boolean isMerchantApproved(final Merchant merchant) {
        return merchant == null || "Approved".equalsIgnoreCase(merchant.getShopStatus());
    }

    private boolean canMerchantCheckout(final Merchant merchant) {
        return merchant != null
                && "COMPLETED".equalsIgnoreCase(merchant.getPaymentOnboardingStatus())
                && merchant.getWechatSubMerchantId() != null
                && !merchant.getWechatSubMerchantId().isBlank();
    }

    private void applyReviewDates(final Product products) {
        final String status = products.getProductStatus();
        if ("Pending".equalsIgnoreCase(status)) {
            products.setSubmittedAt(OffsetDateTime.now());
            products.setReviewedAt(null);
            products.setReviewNote(null);
            return;
        }
        if ("Approved".equalsIgnoreCase(status)) {
            products.setReviewedAt(OffsetDateTime.now());
            products.setReviewNote(null);
            return;
        }
        if ("Rejected".equalsIgnoreCase(status)) {
            products.setReviewedAt(OffsetDateTime.now());
        }
    }

    private Merchant resolveMerchant(final Integer merchantId, final Integer userId) {
        if (merchantId != null) {
            return merchantRepository.findById(merchantId)
                    .orElseThrow(() -> new NotFoundException("merchant not found"));
        }
        if (userId != null) {
            final AppUser user = usersRepository.findById(userId)
                    .orElseThrow(() -> new NotFoundException("user not found"));
            return merchantRepository.findFirstByUser(user);
        }
        return null;
    }

    public ReferencedWarning getReferencedWarning(final Integer productId) {
        final ReferencedWarning referencedWarning = new ReferencedWarning();
        final Product products = productsRepository.findById(productId)
                .orElseThrow(NotFoundException::new);
        final CartItem productCartItems = cartItemsRepository.findFirstByProduct(products);
        if (productCartItems != null) {
            referencedWarning.setKey("products.cartItems.product.referenced");
            referencedWarning.addParam(productCartItems.getCartItemId());
            return referencedWarning;
        }
        final OrderItem productOrderDetail = orderDetailRepository.findFirstByProduct(products);
        if (productOrderDetail != null) {
            referencedWarning.setKey("products.orderDetail.product.referenced");
            referencedWarning.addParam(productOrderDetail.getOrderDetailId());
            return referencedWarning;
        }
        final ProductReview productUserReviews = userReviewsRepository.findFirstByProduct(products);
        if (productUserReviews != null) {
            referencedWarning.setKey("products.userReviews.product.referenced");
            referencedWarning.addParam(productUserReviews.getReviewId());
            return referencedWarning;
        }
        if (productFavoriteRepository.findFirstByProduct(products) != null) {
            referencedWarning.setKey("products.favorites.product.referenced");
            referencedWarning.addParam(productId);
            return referencedWarning;
        }
        if (productHistoryRepository.findFirstByProduct(products) != null) {
            referencedWarning.setKey("products.history.product.referenced");
            referencedWarning.addParam(productId);
            return referencedWarning;
        }
        return null;
    }

}
