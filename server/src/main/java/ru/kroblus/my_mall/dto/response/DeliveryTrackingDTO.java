package ru.kroblus.my_mall.dto.response;

import java.time.OffsetDateTime;
import java.util.List;
import lombok.AllArgsConstructor;
import lombok.Getter;


@Getter
@AllArgsConstructor
public class DeliveryTrackingDTO {

    private Integer deliveryPackageId;

    private Integer deliveryPersonId;

    private String deliveryPersonName;

    private Boolean trackingEnabled;

    private String trackingMode;

    private OffsetDateTime assignedAt;

    private OffsetDateTime deliveredAt;

    private DeliveryLocationPointDTO latestLocation;

    private List<DeliveryLocationPointDTO> locations;

}
