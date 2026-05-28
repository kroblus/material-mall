package ru.kroblus.my_mall.dto.request;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ReviewStatusUpdateRequest {
    private String status;
    private String reviewNote;
}
