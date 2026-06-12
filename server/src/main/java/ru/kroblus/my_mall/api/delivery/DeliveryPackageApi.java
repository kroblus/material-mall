package ru.kroblus.my_mall.api.delivery;

import java.util.List;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import ru.kroblus.my_mall.dto.request.StatusUpdateRequest;
import ru.kroblus.my_mall.dto.response.DeliveryPackageDTO;
import ru.kroblus.my_mall.dto.response.DeliveryTrackingDTO;
import ru.kroblus.my_mall.service.delivery.DeliveryService;
import ru.kroblus.my_mall.service.delivery.DeliveryTrackingService;
import ru.kroblus.my_mall.security.RequestAuthorization;


@RestController
@RequestMapping(value = "/api/delivery-packages", produces = MediaType.APPLICATION_JSON_VALUE)
public class DeliveryPackageApi {

    private final DeliveryService deliveryService;
    private final DeliveryTrackingService deliveryTrackingService;
    private final RequestAuthorization requestAuthorization;

    public DeliveryPackageApi(
            final DeliveryService deliveryService,
            final DeliveryTrackingService deliveryTrackingService,
            final RequestAuthorization requestAuthorization) {
        this.deliveryService = deliveryService;
        this.deliveryTrackingService = deliveryTrackingService;
        this.requestAuthorization = requestAuthorization;
    }

    @GetMapping
    @PreAuthorize("@requestAuthorization.canListDeliveryPackages(#deliveryPersonId)")
    public ResponseEntity<List<DeliveryPackageDTO>> getDeliveryPackages(
            @RequestParam(name = "deliveryPersonId", required = false) final Integer deliveryPersonId,
            @RequestParam(name = "orderId", required = false) final Integer orderId,
            @RequestParam(name = "status", required = false) final String status) {
        return ResponseEntity.ok(deliveryService.findPackages(deliveryPersonId, orderId, status));
    }

    @PutMapping("/{packageId}/status")
    @PreAuthorize("@requestAuthorization.canManageDeliveryPackage(#packageId)")
    public ResponseEntity<DeliveryPackageDTO> updateDeliveryPackageStatus(
            @PathVariable(name = "packageId") final Integer packageId,
            @RequestBody final StatusUpdateRequest statusUpdateRequest) {
        return ResponseEntity.ok(deliveryService.updateStatus(
                packageId,
                statusUpdateRequest.getStatus(),
                requestAuthorization.isAdmin()
                        ? statusUpdateRequest.getDeliveryPersonId()
                        : requestAuthorization.currentDeliveryPersonId()
        ));
    }

    @PutMapping("/{packageId}/assign/retry")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<DeliveryPackageDTO> retryDeliveryPackageAssignment(
            @PathVariable(name = "packageId") final Integer packageId) {
        return ResponseEntity.ok(deliveryService.retryAssignment(packageId));
    }

    @GetMapping("/{packageId}/tracking")
    @PreAuthorize("@requestAuthorization.canViewDeliveryTracking(#packageId)")
    public ResponseEntity<DeliveryTrackingDTO> getDeliveryPackageTracking(
            @PathVariable(name = "packageId") final Integer packageId) {
        return ResponseEntity.ok(deliveryTrackingService.getPackageTracking(packageId));
    }

}
