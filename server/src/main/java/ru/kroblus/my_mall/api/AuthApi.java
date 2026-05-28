package ru.kroblus.my_mall.api;

import java.time.OffsetDateTime;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import ru.kroblus.my_mall.dto.MerchantDTO;
import ru.kroblus.my_mall.dto.UserDTO;
import ru.kroblus.my_mall.dto.request.LoginRequest;
import ru.kroblus.my_mall.dto.request.RegisterRequest;
import ru.kroblus.my_mall.dto.response.AuthResponse;
import ru.kroblus.my_mall.entity.AppUser;
import ru.kroblus.my_mall.entity.Merchant;
import ru.kroblus.my_mall.repository.AdminRepository;
import ru.kroblus.my_mall.repository.MerchantRepository;
import ru.kroblus.my_mall.repository.UserRepository;
import ru.kroblus.my_mall.service.MerchantService;
import ru.kroblus.my_mall.service.UserService;

@RestController
@RequestMapping("/api/auth")
public class AuthApi {

    private final UserRepository userRepository;
    private final UserService userService;
    private final MerchantService merchantService;
    private final AdminRepository adminRepository;
    private final MerchantRepository merchantRepository;
    private final PasswordEncoder passwordEncoder;

    public AuthApi(
            final UserRepository userRepository,
            final UserService userService,
            final MerchantService merchantService,
            final AdminRepository adminRepository,
            final MerchantRepository merchantRepository,
            final PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.userService = userService;
        this.merchantService = merchantService;
        this.adminRepository = adminRepository;
        this.merchantRepository = merchantRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody final LoginRequest loginRequest) {
        final AppUser user = userRepository.findByEmail(loginRequest.getEmail());
        if (user == null || !passwordMatches(loginRequest.getPassword(), user.getPassword())) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Invalid credentials");
        }
        return ResponseEntity.ok(buildAuthResponse("Login successful", user, resolveRole(user)));
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody final RegisterRequest registerRequest) {
        final UserDTO user = registerRequest.getUser();
        if (user == null || user.getEmail() == null || user.getPassword() == null) {
            return ResponseEntity.badRequest().body("User email and password are required");
        }
        if (userService.emailExists(user.getEmail())) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body("Email already exists");
        }

        user.setPassword(passwordEncoder.encode(user.getPassword()));
        user.setCreatedAt(OffsetDateTime.now());
        final Integer userId = userService.create(user);

        final String role = normalizeRole(registerRequest.getRole());
        if ("merchant".equals(role)) {
            final MerchantDTO merchant = new MerchantDTO();
            merchant.setUser(userId);
            merchant.setShopName(registerRequest.getShopName());
            merchant.setShopPhone(registerRequest.getShopPhone());
            merchant.setShopDescription(registerRequest.getShopDescription());
            merchantService.create(merchant);
        }

        final AppUser createdUser = userRepository.findById(userId).orElseThrow();
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(buildAuthResponse("Registration successful", createdUser, role));
    }

    private AuthResponse buildAuthResponse(final String message, final AppUser user, final String role) {
        return new AuthResponse(
                message,
                role,
                userService.get(user.getUserId()),
                resolveMerchantId(user),
                resolveShopName(user),
                resolveShopStatus(user),
                resolveReviewNote(user)
        );
    }

    private boolean passwordMatches(final String rawPassword, final String storedPassword) {
        return storedPassword != null
                && (passwordEncoder.matches(rawPassword, storedPassword) || rawPassword.equals(storedPassword));
    }

    private String resolveRole(final AppUser user) {
        if (adminRepository.findFirstByUser(user) != null) {
            return "admin";
        }
        if (merchantRepository.findFirstByUser(user) != null) {
            return "merchant";
        }
        return "user";
    }

    private String normalizeRole(final String role) {
        return "merchant".equalsIgnoreCase(role) ? "merchant" : "user";
    }

    private Integer resolveMerchantId(final AppUser user) {
        final Merchant merchant = merchantRepository.findFirstByUser(user);
        return merchant == null ? null : merchant.getMerchantId();
    }

    private String resolveShopName(final AppUser user) {
        final Merchant merchant = merchantRepository.findFirstByUser(user);
        return merchant == null ? null : merchant.getShopName();
    }

    private String resolveShopStatus(final AppUser user) {
        final Merchant merchant = merchantRepository.findFirstByUser(user);
        return merchant == null ? null : merchant.getShopStatus();
    }

    private String resolveReviewNote(final AppUser user) {
        final Merchant merchant = merchantRepository.findFirstByUser(user);
        return merchant == null ? null : merchant.getReviewNote();
    }
}
