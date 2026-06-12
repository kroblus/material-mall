package ru.kroblus.my_mall.api.notification;

import java.util.List;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import ru.kroblus.my_mall.dto.response.NotificationDTO;
import ru.kroblus.my_mall.service.notification.NotificationService;

@RestController
@RequestMapping(value = "/api/me/notifications", produces = MediaType.APPLICATION_JSON_VALUE)
public class NotificationApi {

    private final NotificationService notificationService;

    public NotificationApi(final NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @GetMapping
    public ResponseEntity<List<NotificationDTO>> getNotifications(final Authentication authentication) {
        return ResponseEntity.ok(notificationService.findForUser(authentication.getName()));
    }

    @PatchMapping("/{notificationId}/read")
    public ResponseEntity<NotificationDTO> markRead(
            @PathVariable final Integer notificationId,
            final Authentication authentication) {
        return ResponseEntity.ok(notificationService.markRead(authentication.getName(), notificationId));
    }

    @PatchMapping("/{notificationId}/archive")
    public ResponseEntity<NotificationDTO> archive(
            @PathVariable final Integer notificationId,
            final Authentication authentication) {
        return ResponseEntity.ok(notificationService.archive(authentication.getName(), notificationId));
    }
}
