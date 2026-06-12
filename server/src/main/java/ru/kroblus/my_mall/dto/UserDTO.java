package ru.kroblus.my_mall.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.Size;
import java.time.OffsetDateTime;
import lombok.Getter;
import lombok.Setter;
import ru.kroblus.my_mall.dto.validation.UserEmailUnique;


@Getter
@Setter
public class UserDTO {

    private Integer userId;

    @Size(max = 50)
    private String firstName;

    @Size(max = 50)
    private String lastName;

    @Size(max = 100)
    @UserEmailUnique
    private String email;

    @Size(max = 255)
    @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
    private String password;

    private String address;

    @Size(max = 15)
    private String phoneNumber;

    private OffsetDateTime createdAt;

    private Boolean emailVerified;

    private OffsetDateTime emailVerifiedAt;

}
