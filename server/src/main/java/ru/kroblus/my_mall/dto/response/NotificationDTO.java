package ru.kroblus.my_mall.dto.response;

import java.time.OffsetDateTime;
import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public class NotificationDTO {

    private Integer notificationId;
    private String type;
    private String title;
    private String message;
    private OffsetDateTime createdAt;
    private OffsetDateTime readAt;
    private OffsetDateTime archivedAt;
}
