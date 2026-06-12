package ru.kroblus.my_mall.dto.request;

import lombok.Getter;
import lombok.Setter;


@Getter
@Setter
public class DeliveryTrackingUpdateRequest {

    private Boolean enabled;

    private String mode;

}
