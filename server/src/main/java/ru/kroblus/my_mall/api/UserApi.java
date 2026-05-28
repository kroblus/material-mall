package ru.kroblus.my_mall.api;

import io.swagger.v3.oas.annotations.responses.ApiResponse;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import ru.kroblus.my_mall.dto.UserDTO;
import ru.kroblus.my_mall.dto.request.UserProfileUpdateRequest;
import ru.kroblus.my_mall.exception.ReferencedException;
import ru.kroblus.my_mall.exception.ReferencedWarning;
import ru.kroblus.my_mall.service.UserService;


@RestController
@RequestMapping(value = "/api/users", produces = MediaType.APPLICATION_JSON_VALUE)
public class UserApi {

    private final UserService usersService;
    private final PasswordEncoder passwordEncoder;

    public UserApi(final UserService usersService, final PasswordEncoder passwordEncoder) {
        this.usersService = usersService;
        this.passwordEncoder = passwordEncoder;
    }

    @GetMapping
    public ResponseEntity<List<UserDTO>> getAllUserss() {
        return ResponseEntity.ok(usersService.findAll());
    }

    @GetMapping("/{userId}")
    public ResponseEntity<UserDTO> getUsers(@PathVariable(name = "userId") final Integer userId) {
        return ResponseEntity.ok(usersService.get(userId));
    }

    @PostMapping
    @ApiResponse(responseCode = "201")
    public ResponseEntity<Integer> createUsers(@RequestBody @Valid final UserDTO usersDTO) {
        final Integer createdUserId = usersService.create(usersDTO);
        return new ResponseEntity<>(createdUserId, HttpStatus.CREATED);
    }

    @PutMapping("/{userId}")
    public ResponseEntity<Integer> updateUsers(@PathVariable(name = "userId") final Integer userId,
            @RequestBody @Valid final UserDTO usersDTO) {
        usersService.update(userId, usersDTO);
        return ResponseEntity.ok(userId);
    }

    @PatchMapping("/{userId}/profile")
    public ResponseEntity<UserDTO> updateProfile(
            @PathVariable(name = "userId") final Integer userId,
            @RequestBody final UserProfileUpdateRequest updateRequest) {
        final UserDTO user = usersService.get(userId);
        switch (updateRequest.getField()) {
            case "name" -> {
                final String[] parts = updateRequest.getValue().trim().split("\\s+", 2);
                user.setFirstName(parts[0]);
                user.setLastName(parts.length > 1 ? parts[1] : "");
            }
            case "phone" -> user.setPhoneNumber(updateRequest.getValue());
            case "email" -> user.setEmail(updateRequest.getValue());
            case "password" -> user.setPassword(passwordEncoder.encode(updateRequest.getValue()));
            case "address" -> user.setAddress(updateRequest.getValue());
            default -> {
                return ResponseEntity.badRequest().build();
            }
        }
        usersService.update(userId, user);
        return ResponseEntity.ok(usersService.get(userId));
    }

    @DeleteMapping("/{userId}")
    @ApiResponse(responseCode = "204")
    public ResponseEntity<Void> deleteUsers(@PathVariable(name = "userId") final Integer userId) {
        final ReferencedWarning referencedWarning = usersService.getReferencedWarning(userId);
        if (referencedWarning != null) {
            throw new ReferencedException(referencedWarning);
        }
        usersService.delete(userId);
        return ResponseEntity.noContent().build();
    }

}
