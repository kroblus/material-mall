package ru.kroblus.my_mall.dto;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

class UserDTOTest {

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Test
    void passwordIsAcceptedOnInputButNeverSerialized() throws Exception {
        final UserDTO input = objectMapper.readValue("""
                {"email":"buyer@example.com","password":"secret"}
                """, UserDTO.class);

        assertThat(input.getPassword()).isEqualTo("secret");
        assertThat(objectMapper.writeValueAsString(input)).doesNotContain("password", "secret");
    }
}
