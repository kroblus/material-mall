package ru.kroblus.my_mall.dto.request;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class UserProfileUpdateRequest {
    private String field;
    private String value;
}
