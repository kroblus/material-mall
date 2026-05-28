package ru.kroblus.my_mall.dto;

import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;
import ru.kroblus.my_mall.dto.validation.CategoryNameUnique;


@Getter
@Setter
public class CategoryDTO {

    private Integer categoryId;

    @Size(max = 50)
    @CategoryNameUnique
    private String categoryName;

}
