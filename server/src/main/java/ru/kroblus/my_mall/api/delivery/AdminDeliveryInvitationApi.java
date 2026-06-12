package ru.kroblus.my_mall.api.delivery;

import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import ru.kroblus.my_mall.dto.request.DeliveryInvitationRequest;
import ru.kroblus.my_mall.service.auth.AuthTokenService;

@RestController
@RequestMapping(value = "/api/admin/delivery-invitations", produces = MediaType.APPLICATION_JSON_VALUE)
@PreAuthorize("hasRole('ADMIN')")
public class AdminDeliveryInvitationApi {

    private final AuthTokenService authTokenService;

    public AdminDeliveryInvitationApi(final AuthTokenService authTokenService) {
        this.authTokenService = authTokenService;
    }

    @PostMapping
    public ResponseEntity<Void> invite(@RequestBody final DeliveryInvitationRequest request) {
        authTokenService.issueDeliveryInvitation(request);
        return ResponseEntity.accepted().build();
    }
}
