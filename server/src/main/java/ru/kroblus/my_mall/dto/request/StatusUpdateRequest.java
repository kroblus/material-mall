package ru.kroblus.my_mall.dto.request;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class StatusUpdateRequest {
    private String status;
    private String reviewNote;
    private Integer deliveryPersonId;
    private String wechatSubMerchantId;
}
