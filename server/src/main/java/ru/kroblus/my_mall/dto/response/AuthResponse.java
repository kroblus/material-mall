package ru.kroblus.my_mall.dto.response;

import lombok.AllArgsConstructor;
import lombok.Getter;
import ru.kroblus.my_mall.dto.UserDTO;

@Getter
@AllArgsConstructor
public class AuthResponse {
    private String message;
    private String role;
    private UserDTO user;
    private Integer merchantId;
    private String shopName;
    private String shopStatus;
    private String reviewNote;
    private Integer deliveryPersonId;
}
