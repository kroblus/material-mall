package ru.kroblus.my_mall.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;


@Getter
@Setter
public class AdminDTO {

    private Integer adminId;

    @NotNull
    private Integer user;

}
