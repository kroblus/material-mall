package ru.kroblus.my_mall.service.commerce;

import java.util.List;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ru.kroblus.my_mall.entity.CartItem;
import ru.kroblus.my_mall.entity.Cart;
import ru.kroblus.my_mall.entity.AppUser;
import ru.kroblus.my_mall.dto.CartDTO;
import ru.kroblus.my_mall.dto.response.CartItemViewDTO;
import ru.kroblus.my_mall.dto.response.CartViewDTO;
import ru.kroblus.my_mall.repository.CartItemRepository;
import ru.kroblus.my_mall.repository.CartRepository;
import ru.kroblus.my_mall.repository.UserRepository;
import ru.kroblus.my_mall.repository.ProductRepository;
import ru.kroblus.my_mall.entity.Product;
import ru.kroblus.my_mall.entity.Merchant;
import java.time.OffsetDateTime;
import ru.kroblus.my_mall.exception.NotFoundException;
import ru.kroblus.my_mall.exception.ReferencedWarning;


@Service
public class CartService {

    private final CartRepository cartsRepository;
    private final UserRepository usersRepository;
    private final CartItemRepository cartItemsRepository;
    private final ProductRepository productsRepository;

    public CartService(final CartRepository cartsRepository,
            final UserRepository usersRepository, final CartItemRepository cartItemsRepository,
            final ProductRepository productsRepository) {
        this.cartsRepository = cartsRepository;
        this.usersRepository = usersRepository;
        this.cartItemsRepository = cartItemsRepository;
        this.productsRepository = productsRepository;
    }

    public List<CartDTO> findAll() {
        final List<Cart> cartses = cartsRepository.findAll(Sort.by("cartId"));
        return cartses.stream()
                .map(carts -> mapToDTO(carts, new CartDTO()))
                .toList();
    }

    public CartDTO get(final Integer cartId) {
        return cartsRepository.findById(cartId)
                .map(carts -> mapToDTO(carts, new CartDTO()))
                .orElseThrow(NotFoundException::new);
    }

    public Integer create(final CartDTO cartsDTO) {
        final Cart carts = new Cart();
        mapToEntity(cartsDTO, carts);
        return cartsRepository.save(carts).getCartId();
    }

    public void update(final Integer cartId, final CartDTO cartsDTO) {
        final Cart carts = cartsRepository.findById(cartId)
                .orElseThrow(NotFoundException::new);
        mapToEntity(cartsDTO, carts);
        cartsRepository.save(carts);
    }

    public void delete(final Integer cartId) {
        cartsRepository.deleteById(cartId);
    }

    @Transactional(readOnly = true)
    public CartViewDTO getCartViewByUser(final Integer userId) {
        final AppUser user = usersRepository.findById(userId)
                .orElseThrow(() -> new NotFoundException("user not found"));
        final Cart cart = cartsRepository.findFirstByUser(user);
        if (cart == null) {
            return new CartViewDTO(null, userId, List.of());
        }
        return mapToView(cart);
    }

    @Transactional
    public CartViewDTO addItem(final Integer userId, final Integer productId, final Integer quantity) {
        final Cart cart = getOrCreateCart(userId);
        final Product product = productsRepository.findById(productId)
                .orElseThrow(() -> new NotFoundException("product not found"));
        CartItem item = cartItemsRepository.findFirstByCartAndProduct(cart, product);
        if (item == null) {
            item = new CartItem();
            item.setCart(cart);
            item.setProduct(product);
            item.setQuantity(Math.max(1, quantity == null ? 1 : quantity));
        } else {
            item.setQuantity(item.getQuantity() + Math.max(1, quantity == null ? 1 : quantity));
        }
        cartItemsRepository.save(item);
        return mapToView(cart);
    }

    @Transactional
    public CartViewDTO updateItemQuantity(final Integer userId, final Integer cartItemId,
                                          final Integer quantity) {
        final Cart cart = getOrCreateCart(userId);
        final CartItem item = cartItemsRepository.findById(cartItemId)
                .orElseThrow(() -> new NotFoundException("cart item not found"));
        if (!item.getCart().getCartId().equals(cart.getCartId())) {
            throw new NotFoundException("cart item not found");
        }
        if (quantity == null || quantity <= 0) {
            cartItemsRepository.delete(item);
        } else {
            item.setQuantity(quantity);
            cartItemsRepository.save(item);
        }
        return mapToView(cart);
    }

    @Transactional
    public CartViewDTO removeItem(final Integer userId, final Integer cartItemId) {
        return updateItemQuantity(userId, cartItemId, 0);
    }

    @Transactional
    public CartViewDTO clearCart(final Integer userId) {
        final Cart cart = getOrCreateCart(userId);
        cartItemsRepository.deleteAll(cartItemsRepository.findAllByCart(cart));
        return mapToView(cart);
    }

    private CartDTO mapToDTO(final Cart carts, final CartDTO cartsDTO) {
        cartsDTO.setCartId(carts.getCartId());
        cartsDTO.setCreatedAt(carts.getCreatedAt());
        cartsDTO.setUser(carts.getUser() == null ? null : carts.getUser().getUserId());
        return cartsDTO;
    }

    private Cart mapToEntity(final CartDTO cartsDTO, final Cart carts) {
        carts.setCreatedAt(cartsDTO.getCreatedAt());
        final AppUser user = cartsDTO.getUser() == null ? null : usersRepository.findById(cartsDTO.getUser())
                .orElseThrow(() -> new NotFoundException("user not found"));
        carts.setUser(user);
        return carts;
    }

    public ReferencedWarning getReferencedWarning(final Integer cartId) {
        final ReferencedWarning referencedWarning = new ReferencedWarning();
        final Cart carts = cartsRepository.findById(cartId)
                .orElseThrow(NotFoundException::new);
        final CartItem cartCartItems = cartItemsRepository.findFirstByCart(carts);
        if (cartCartItems != null) {
            referencedWarning.setKey("carts.cartItems.cart.referenced");
            referencedWarning.addParam(cartCartItems.getCartItemId());
            return referencedWarning;
        }
        return null;
    }

    private Cart getOrCreateCart(final Integer userId) {
        final AppUser user = usersRepository.findById(userId)
                .orElseThrow(() -> new NotFoundException("user not found"));
        Cart cart = cartsRepository.findFirstByUser(user);
        if (cart == null) {
            cart = new Cart();
            cart.setUser(user);
            cart.setCreatedAt(OffsetDateTime.now());
            cart = cartsRepository.save(cart);
        }
        return cart;
    }

    private CartViewDTO mapToView(final Cart cart) {
        final List<CartItemViewDTO> items = cartItemsRepository.findAllByCart(cart).stream()
                .map(this::mapItemToView)
                .toList();
        return new CartViewDTO(
                cart.getCartId(),
                cart.getUser() == null ? null : cart.getUser().getUserId(),
                items
        );
    }

    private CartItemViewDTO mapItemToView(final CartItem item) {
        final Product product = item.getProduct();
        final Merchant merchant = product == null ? null : product.getMerchant();
        return new CartItemViewDTO(
                item.getCartItemId(),
                product == null ? null : product.getProductId(),
                product == null ? null : product.getProductName(),
                product == null ? null : product.getProductImageUrl(),
                product == null ? null : product.getPrice(),
                product == null ? null : product.getStockQuantity(),
                item.getQuantity(),
                merchant == null ? null : merchant.getMerchantId(),
                merchant == null ? null : merchant.getShopName(),
                merchant == null ? null : merchant.getPaymentOnboardingStatus(),
                canMerchantCheckout(merchant)
        );
    }

    private boolean canMerchantCheckout(final Merchant merchant) {
        return merchant != null
                && "COMPLETED".equalsIgnoreCase(merchant.getPaymentOnboardingStatus())
                && merchant.getWechatSubMerchantId() != null
                && !merchant.getWechatSubMerchantId().isBlank();
    }

}
