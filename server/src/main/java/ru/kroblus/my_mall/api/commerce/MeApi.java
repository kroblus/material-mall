package ru.kroblus.my_mall.api.commerce;

import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import ru.kroblus.my_mall.dto.request.CartItemRequest;
import ru.kroblus.my_mall.dto.request.CheckoutRequest;
import ru.kroblus.my_mall.dto.response.CartViewDTO;
import ru.kroblus.my_mall.dto.response.CheckoutQuoteDTO;
import ru.kroblus.my_mall.dto.response.OrderViewDTO;
import ru.kroblus.my_mall.dto.response.ProductViewDTO;
import ru.kroblus.my_mall.entity.AppUser;
import ru.kroblus.my_mall.exception.NotFoundException;
import ru.kroblus.my_mall.repository.UserRepository;
import ru.kroblus.my_mall.service.commerce.CartService;
import ru.kroblus.my_mall.service.commerce.CouponService;
import ru.kroblus.my_mall.service.commerce.OrderService;
import ru.kroblus.my_mall.service.engagement.UserProductActivityService;

@RestController
@RequestMapping(value = "/api/me", produces = MediaType.APPLICATION_JSON_VALUE)
public class MeApi {

    private final UserRepository userRepository;
    private final CartService cartService;
    private final CouponService couponService;
    private final OrderService orderService;
    private final UserProductActivityService activityService;

    public MeApi(final UserRepository userRepository,
            final CartService cartService,
            final CouponService couponService,
            final OrderService orderService,
            final UserProductActivityService activityService) {
        this.userRepository = userRepository;
        this.cartService = cartService;
        this.couponService = couponService;
        this.orderService = orderService;
        this.activityService = activityService;
    }

    @GetMapping("/cart")
    public ResponseEntity<CartViewDTO> getCart(final Authentication authentication) {
        return ResponseEntity.ok(cartService.getCartViewByUser(userId(authentication)));
    }

    @PostMapping("/cart/items")
    public ResponseEntity<CartViewDTO> addCartItem(
            @RequestBody final CartItemRequest request,
            final Authentication authentication) {
        return ResponseEntity.ok(cartService.addItem(
                userId(authentication), request.getProductId(), request.getQuantity()));
    }

    @PutMapping("/cart/items/{cartItemId}")
    public ResponseEntity<CartViewDTO> updateCartItem(
            @PathVariable final Integer cartItemId,
            @RequestBody final CartItemRequest request,
            final Authentication authentication) {
        return ResponseEntity.ok(cartService.updateItemQuantity(
                userId(authentication), cartItemId, request.getQuantity()));
    }

    @DeleteMapping("/cart/items/{cartItemId}")
    public ResponseEntity<CartViewDTO> removeCartItem(
            @PathVariable final Integer cartItemId,
            final Authentication authentication) {
        return ResponseEntity.ok(cartService.removeItem(userId(authentication), cartItemId));
    }

    @DeleteMapping("/cart/items")
    public ResponseEntity<CartViewDTO> clearCart(final Authentication authentication) {
        return ResponseEntity.ok(cartService.clearCart(userId(authentication)));
    }

    @GetMapping("/orders")
    public ResponseEntity<List<OrderViewDTO>> getOrders(final Authentication authentication) {
        return ResponseEntity.ok(orderService.findViewsByUser(userId(authentication)));
    }

    @PostMapping("/orders/checkout")
    public ResponseEntity<OrderViewDTO> checkout(
            @RequestBody(required = false) final CheckoutRequest request,
            final Authentication authentication) {
        return new ResponseEntity<>(
                orderService.checkout(userId(authentication), request),
                HttpStatus.CREATED
        );
    }

    @GetMapping("/checkout/quote")
    public ResponseEntity<CheckoutQuoteDTO> getCheckoutQuote(final Authentication authentication) {
        return ResponseEntity.ok(couponService.quote(authentication.getName()));
    }

    @GetMapping("/favorites")
    public ResponseEntity<List<ProductViewDTO>> getFavorites(final Authentication authentication) {
        return ResponseEntity.ok(activityService.getFavorites(userId(authentication)));
    }

    @PostMapping("/favorites/{productId}")
    public ResponseEntity<ProductViewDTO> addFavorite(
            @PathVariable final Integer productId,
            final Authentication authentication) {
        return ResponseEntity.ok(activityService.addFavorite(userId(authentication), productId));
    }

    @DeleteMapping("/favorites/{productId}")
    public ResponseEntity<Void> removeFavorite(
            @PathVariable final Integer productId,
            final Authentication authentication) {
        activityService.removeFavorite(userId(authentication), productId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/history")
    public ResponseEntity<List<ProductViewDTO>> getHistory(final Authentication authentication) {
        return ResponseEntity.ok(activityService.getHistory(userId(authentication)));
    }

    @PostMapping("/history/{productId}")
    public ResponseEntity<ProductViewDTO> recordHistory(
            @PathVariable final Integer productId,
            final Authentication authentication) {
        return ResponseEntity.ok(activityService.recordHistory(userId(authentication), productId));
    }

    @DeleteMapping("/history/{productId}")
    public ResponseEntity<Void> removeHistory(
            @PathVariable final Integer productId,
            final Authentication authentication) {
        activityService.removeHistory(userId(authentication), productId);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/history")
    public ResponseEntity<Void> clearHistory(final Authentication authentication) {
        activityService.clearHistory(userId(authentication));
        return ResponseEntity.noContent().build();
    }

    private Integer userId(final Authentication authentication) {
        final AppUser user = userRepository.findByEmail(authentication.getName());
        if (user == null) {
            throw new NotFoundException("user not found");
        }
        return user.getUserId();
    }
}
