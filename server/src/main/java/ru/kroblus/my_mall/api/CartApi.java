package ru.kroblus.my_mall.api;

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
import org.springframework.web.bind.annotation.RestController;
import ru.kroblus.my_mall.dto.request.CartItemRequest;
import ru.kroblus.my_mall.dto.response.CartViewDTO;
import ru.kroblus.my_mall.service.CartService;


@RestController
@RequestMapping(value = "/api/users/{userId}/cart", produces = MediaType.APPLICATION_JSON_VALUE)
public class CartApi {

    private final CartService cartsService;

    public CartApi(final CartService cartsService) {
        this.cartsService = cartsService;
    }

    @GetMapping
    public ResponseEntity<CartViewDTO> getCartViewByUser(
            @PathVariable(name = "userId") final Integer userId) {
        return ResponseEntity.ok(cartsService.getCartViewByUser(userId));
    }

    @PostMapping("/items")
    public ResponseEntity<CartViewDTO> addItem(
            @PathVariable(name = "userId") final Integer userId,
            @RequestBody final CartItemRequest request) {
        return ResponseEntity.ok(cartsService.addItem(userId, request.getProductId(), request.getQuantity()));
    }

    @PutMapping("/items/{cartItemId}")
    public ResponseEntity<CartViewDTO> updateItemQuantity(
            @PathVariable(name = "userId") final Integer userId,
            @PathVariable(name = "cartItemId") final Integer cartItemId,
            @RequestBody final CartItemRequest request) {
        return ResponseEntity.ok(cartsService.updateItemQuantity(userId, cartItemId, request.getQuantity()));
    }

    @DeleteMapping("/items/{cartItemId}")
    public ResponseEntity<CartViewDTO> removeItem(
            @PathVariable(name = "userId") final Integer userId,
            @PathVariable(name = "cartItemId") final Integer cartItemId) {
        return ResponseEntity.ok(cartsService.removeItem(userId, cartItemId));
    }

    @DeleteMapping("/items")
    public ResponseEntity<CartViewDTO> clearCart(
            @PathVariable(name = "userId") final Integer userId) {
        return ResponseEntity.ok(cartsService.clearCart(userId));
    }

}
