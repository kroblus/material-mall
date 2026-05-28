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
import org.springframework.web.bind.annotation.RestController;
import ru.kroblus.my_mall.dto.OrderDTO;
import ru.kroblus.my_mall.dto.response.OrderViewDTO;
import ru.kroblus.my_mall.service.OrderService;
import ru.kroblus.my_mall.dto.request.CheckoutRequest;
import ru.kroblus.my_mall.dto.request.StatusUpdateRequest;
import ru.kroblus.my_mall.exception.ReferencedException;
import ru.kroblus.my_mall.exception.ReferencedWarning;


@RestController
@RequestMapping(produces = MediaType.APPLICATION_JSON_VALUE)
public class OrderApi {

    private final OrderService ordersService;

    public OrderApi(final OrderService ordersService) {
        this.ordersService = ordersService;
    }

    @GetMapping("/api/orders")
    public ResponseEntity<List<OrderViewDTO>> getAllOrderViews() {
        return ResponseEntity.ok(ordersService.findAllViews());
    }

    @GetMapping("/api/users/{userId}/orders")
    public ResponseEntity<List<OrderViewDTO>> getOrderViewsByUser(
            @PathVariable(name = "userId") final Integer userId) {
        return ResponseEntity.ok(ordersService.findViewsByUser(userId));
    }

    @GetMapping("/api/orders/{orderId}")
    public ResponseEntity<OrderDTO> getOrders(
            @PathVariable(name = "orderId") final Integer orderId) {
        return ResponseEntity.ok(ordersService.get(orderId));
    }

    @PostMapping("/api/orders")
    @ApiResponse(responseCode = "201")
    public ResponseEntity<Integer> createOrders(@RequestBody @Valid final OrderDTO ordersDTO) {
        final Integer createdOrderId = ordersService.create(ordersDTO);
        return new ResponseEntity<>(createdOrderId, HttpStatus.CREATED);
    }

    @PostMapping("/api/users/{userId}/orders/checkout")
    @ApiResponse(responseCode = "201")
    public ResponseEntity<OrderViewDTO> checkout(
            @PathVariable(name = "userId") final Integer userId,
            @RequestBody(required = false) final CheckoutRequest checkoutRequest) {
        return new ResponseEntity<>(ordersService.checkout(userId, checkoutRequest), HttpStatus.CREATED);
    }

    @PutMapping("/api/orders/{orderId}")
    public ResponseEntity<Integer> updateOrders(
            @PathVariable(name = "orderId") final Integer orderId,
            @RequestBody @Valid final OrderDTO ordersDTO) {
        ordersService.update(orderId, ordersDTO);
        return ResponseEntity.ok(orderId);
    }

    @PutMapping("/api/orders/{orderId}/status")
    public ResponseEntity<Integer> updateOrderStatus(
            @PathVariable(name = "orderId") final Integer orderId,
            @RequestBody final StatusUpdateRequest statusUpdateRequest) {
        ordersService.updateStatus(orderId, statusUpdateRequest.getStatus());
        return ResponseEntity.ok(orderId);
    }

    @DeleteMapping("/api/orders/{orderId}")
    @ApiResponse(responseCode = "204")
    public ResponseEntity<Void> deleteOrders(
            @PathVariable(name = "orderId") final Integer orderId) {
        final ReferencedWarning referencedWarning = ordersService.getReferencedWarning(orderId);
        if (referencedWarning != null) {
            throw new ReferencedException(referencedWarning);
        }
        ordersService.delete(orderId);
        return ResponseEntity.noContent().build();
    }

}
