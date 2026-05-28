package ru.kroblus.my_mall.dto.response;

import java.time.OffsetDateTime;
import java.util.List;
import lombok.AllArgsConstructor;
import lombok.Getter;


@Getter
@AllArgsConstructor
public class DeliveryPackageDTO {

    private Integer deliveryPackageId;

    private Integer orderId;

    private Integer merchantId;

    private String shopName;

    private String status;

    private OffsetDateTime createdAt;

    private OffsetDateTime updatedAt;

    private OffsetDateTime assignedAt;

    private OffsetDateTime deliveredAt;

    private Integer deliveryPersonId;

    private String deliveryPersonName;

    private String deliveryPersonPhone;

    private String shippingAddress;

    private Integer userId;

    private String userName;

    private List<OrderItemViewDTO> items;

    private List<DeliveryEventDTO> events;

}
