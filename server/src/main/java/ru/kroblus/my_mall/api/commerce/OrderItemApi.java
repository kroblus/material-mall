package ru.kroblus.my_mall.api.commerce;

import io.swagger.v3.oas.annotations.responses.ApiResponse;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import ru.kroblus.my_mall.dto.OrderItemDTO;
import ru.kroblus.my_mall.dto.request.StatusUpdateRequest;
import ru.kroblus.my_mall.service.commerce.OrderItemService;


@RestController
@RequestMapping(value = "/api/order-items", produces = MediaType.APPLICATION_JSON_VALUE)
public class OrderItemApi {

    private final OrderItemService orderDetailService;

    public OrderItemApi(final OrderItemService orderDetailService) {
        this.orderDetailService = orderDetailService;
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<OrderItemDTO>> getAllOrderDetails() {
        return ResponseEntity.ok(orderDetailService.findAll());
    }

    @GetMapping("/{orderItemId}")
    @PreAuthorize("@requestAuthorization.canManageOrderItem(#orderItemId)")
    public ResponseEntity<OrderItemDTO> getOrderDetail(
            @PathVariable(name = "orderItemId") final Integer orderItemId) {
        return ResponseEntity.ok(orderDetailService.get(orderItemId));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    @ApiResponse(responseCode = "201")
    public ResponseEntity<Integer> createOrderDetail(
            @RequestBody @Valid final OrderItemDTO orderDetailDTO) {
        final Integer createdOrderDetailId = orderDetailService.create(orderDetailDTO);
        return new ResponseEntity<>(createdOrderDetailId, HttpStatus.CREATED);
    }

    @PutMapping("/{orderItemId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Integer> updateOrderDetail(
            @PathVariable(name = "orderItemId") final Integer orderItemId,
            @RequestBody @Valid final OrderItemDTO orderDetailDTO) {
        orderDetailService.update(orderItemId, orderDetailDTO);
        return ResponseEntity.ok(orderItemId);
    }

    @PutMapping("/{orderItemId}/status")
    @PreAuthorize("@requestAuthorization.canManageOrderItem(#orderItemId)")
    public ResponseEntity<Integer> updateOrderDetailStatus(
            @PathVariable(name = "orderItemId") final Integer orderItemId,
            @RequestBody final StatusUpdateRequest statusUpdateRequest) {
        orderDetailService.updateStatus(orderItemId, statusUpdateRequest.getStatus());
        return ResponseEntity.ok(orderItemId);
    }

    @DeleteMapping("/{orderItemId}")
    @PreAuthorize("hasRole('ADMIN')")
    @ApiResponse(responseCode = "204")
    public ResponseEntity<Void> deleteOrderDetail(
            @PathVariable(name = "orderItemId") final Integer orderItemId) {
        orderDetailService.delete(orderItemId);
        return ResponseEntity.noContent().build();
    }

}
