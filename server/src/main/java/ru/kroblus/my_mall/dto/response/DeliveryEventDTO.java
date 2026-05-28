package ru.kroblus.my_mall.dto.response;

import java.time.OffsetDateTime;
import lombok.AllArgsConstructor;
import lombok.Getter;


@Getter
@AllArgsConstructor
public class DeliveryEventDTO {

    private Integer deliveryEventId;

    private String status;

    private String note;

    private OffsetDateTime createdAt;

    private Integer deliveryPersonId;

    private String deliveryPersonName;

}
