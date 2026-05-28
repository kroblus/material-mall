package ru.kroblus.my_mall.dto;

import jakarta.validation.constraints.NotNull;
import java.time.OffsetDateTime;
import lombok.Getter;
import lombok.Setter;


@Getter
@Setter
public class CartDTO {

    private Integer cartId;

    private OffsetDateTime createdAt;

    @NotNull
    private Integer user;

}
