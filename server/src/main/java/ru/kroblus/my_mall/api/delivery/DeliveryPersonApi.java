package ru.kroblus.my_mall.api.delivery;

import java.util.List;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import ru.kroblus.my_mall.dto.DeliveryPersonDTO;
import ru.kroblus.my_mall.dto.request.DeliveryLocationRequest;
import ru.kroblus.my_mall.dto.request.DeliveryTrackingUpdateRequest;
import ru.kroblus.my_mall.dto.response.DeliveryLocationPointDTO;
import ru.kroblus.my_mall.service.delivery.DeliveryPersonService;
import ru.kroblus.my_mall.service.delivery.DeliveryTrackingService;


@RestController
@RequestMapping(value = "/api/delivery-people", produces = MediaType.APPLICATION_JSON_VALUE)
public class DeliveryPersonApi {

    private final DeliveryPersonService deliveryPersonService;
    private final DeliveryTrackingService deliveryTrackingService;

    public DeliveryPersonApi(
            final DeliveryPersonService deliveryPersonService,
            final DeliveryTrackingService deliveryTrackingService) {
        this.deliveryPersonService = deliveryPersonService;
        this.deliveryTrackingService = deliveryTrackingService;
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<DeliveryPersonDTO>> getDeliveryPeople() {
        return ResponseEntity.ok(deliveryPersonService.findAll());
    }

    @GetMapping("/user/{userId}")
    @PreAuthorize("@requestAuthorization.isSelfOrAdmin(#userId)")
    public ResponseEntity<DeliveryPersonDTO> getDeliveryPersonByUser(
            @PathVariable(name = "userId") final Integer userId) {
        return ResponseEntity.ok(deliveryPersonService.getByUser(userId));
    }

    @PutMapping("/{deliveryPersonId}/tracking")
    @PreAuthorize("@requestAuthorization.canManageDeliveryPerson(#deliveryPersonId)")
    public ResponseEntity<DeliveryPersonDTO> updateTracking(
            @PathVariable(name = "deliveryPersonId") final Integer deliveryPersonId,
            @RequestBody final DeliveryTrackingUpdateRequest request) {
        return ResponseEntity.ok(deliveryPersonService.updateTracking(
                deliveryPersonId,
                request.getEnabled(),
                request.getMode()
        ));
    }

    @PostMapping("/{deliveryPersonId}/locations")
    @PreAuthorize("@requestAuthorization.canManageDeliveryPerson(#deliveryPersonId)")
    public ResponseEntity<DeliveryLocationPointDTO> recordLocation(
            @PathVariable(name = "deliveryPersonId") final Integer deliveryPersonId,
            @RequestBody final DeliveryLocationRequest request) {
        return ResponseEntity.ok(deliveryTrackingService.recordLocation(deliveryPersonId, request));
    }

}
