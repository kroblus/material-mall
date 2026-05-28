package ru.kroblus.my_mall.dto.request;

import lombok.Getter;
import lombok.Setter;
import ru.kroblus.my_mall.dto.UserDTO;

@Getter
@Setter
public class RegisterRequest {
    private UserDTO user;
    private String role;
    private String shopName;
    private String shopPhone;
    private String shopDescription;
}
