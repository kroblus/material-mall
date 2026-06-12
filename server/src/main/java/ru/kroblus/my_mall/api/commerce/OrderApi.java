package ru.kroblus.my_mall.api.commerce;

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
import org.springframework.web.bind.annotation.RestController;
import ru.kroblus.my_mall.dto.OrderDTO;
import ru.kroblus.my_mall.dto.response.OrderViewDTO;
import ru.kroblus.my_mall.service.commerce.OrderService;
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
    @PreAuthorize("hasAnyRole('ADMIN', 'MERCHANT')")
    public ResponseEntity<List<OrderViewDTO>> getAllOrderViews(final Authentication authentication) {
        return ResponseEntity.ok(ordersService.findVisibleViews(authentication.getName()));
    }

    @GetMapping("/api/orders/{orderId}")
    @PreAuthorize("@requestAuthorization.canViewOrder(#orderId)")
    public ResponseEntity<OrderDTO> getOrders(
            @PathVariable(name = "orderId") final Integer orderId) {
        return ResponseEntity.ok(ordersService.get(orderId));
    }

    @PostMapping("/api/orders")
    @PreAuthorize("hasRole('ADMIN')")
    @ApiResponse(responseCode = "201")
    public ResponseEntity<Integer> createOrders(@RequestBody @Valid final OrderDTO ordersDTO) {
        final Integer createdOrderId = ordersService.create(ordersDTO);
        return new ResponseEntity<>(createdOrderId, HttpStatus.CREATED);
    }

    @PutMapping("/api/orders/{orderId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Integer> updateOrders(
            @PathVariable(name = "orderId") final Integer orderId,
            @RequestBody @Valid final OrderDTO ordersDTO) {
        ordersService.update(orderId, ordersDTO);
        return ResponseEntity.ok(orderId);
    }

    @PutMapping("/api/orders/{orderId}/status")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Integer> updateOrderStatus(
            @PathVariable(name = "orderId") final Integer orderId,
            @RequestBody final StatusUpdateRequest statusUpdateRequest) {
        ordersService.updateStatus(orderId, statusUpdateRequest.getStatus());
        return ResponseEntity.ok(orderId);
    }

    @DeleteMapping("/api/orders/{orderId}")
    @PreAuthorize("hasRole('ADMIN')")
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
