package ru.kroblus.my_mall.dto.request;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class DeliveryInvitationAcceptRequest {
    private String token;
    private String password;
    private String phoneNumber;
    private String address;
}
