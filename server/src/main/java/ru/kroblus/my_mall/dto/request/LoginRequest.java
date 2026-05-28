package ru.kroblus.my_mall.dto.request;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public  class LoginRequest {
    private String email;
    private String password;

    // Getters and setters
}
