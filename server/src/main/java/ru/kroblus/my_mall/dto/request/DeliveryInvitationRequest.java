package ru.kroblus.my_mall.dto.request;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class DeliveryInvitationRequest {
    private String email;
    private String firstName;
    private String lastName;
}
