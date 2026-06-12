package ru.kroblus.my_mall.dto;

import java.time.OffsetDateTime;
import lombok.Getter;
import lombok.Setter;


@Getter
@Setter
public class DeliveryPersonDTO {

    private Integer deliveryPersonId;

    private Boolean active;

    private OffsetDateTime createdAt;

    private Boolean trackingEnabled;

    private String trackingMode;

    private Integer user;

    private String userName;

    private String email;

    private String phoneNumber;

}
