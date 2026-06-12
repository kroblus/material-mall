package ru.kroblus.my_mall.api.auth;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import ru.kroblus.my_mall.dto.MerchantDTO;
import ru.kroblus.my_mall.dto.UserDTO;
import ru.kroblus.my_mall.dto.request.LoginRequest;
import ru.kroblus.my_mall.dto.request.DeliveryInvitationAcceptRequest;
import ru.kroblus.my_mall.dto.request.EmailRequest;
import ru.kroblus.my_mall.dto.request.PasswordResetConfirmRequest;
import ru.kroblus.my_mall.dto.request.RegisterRequest;
import ru.kroblus.my_mall.dto.request.TokenRequest;
import ru.kroblus.my_mall.dto.response.AuthResponse;
import ru.kroblus.my_mall.entity.AppUser;
import ru.kroblus.my_mall.entity.DeliveryPerson;
import ru.kroblus.my_mall.entity.Merchant;
import ru.kroblus.my_mall.repository.AdminRepository;
import ru.kroblus.my_mall.repository.DeliveryPersonRepository;
import ru.kroblus.my_mall.repository.MerchantRepository;
import ru.kroblus.my_mall.repository.UserRepository;
import ru.kroblus.my_mall.service.merchant.MerchantService;
import ru.kroblus.my_mall.service.auth.AuthTokenService;
import ru.kroblus.my_mall.service.user.UserService;

@RestController
@RequestMapping("/api/auth")
public class AuthApi {

    private final UserRepository userRepository;
    private final UserService userService;
    private final MerchantService merchantService;
    private final AdminRepository adminRepository;
    private final MerchantRepository merchantRepository;
    private final DeliveryPersonRepository deliveryPersonRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthTokenService authTokenService;
    private final HttpSessionSecurityContextRepository securityContextRepository =
            new HttpSessionSecurityContextRepository();

    public AuthApi(
            final UserRepository userRepository,
            final UserService userService,
            final MerchantService merchantService,
            final AdminRepository adminRepository,
            final MerchantRepository merchantRepository,
            final DeliveryPersonRepository deliveryPersonRepository,
            final PasswordEncoder passwordEncoder,
            final AuthTokenService authTokenService) {
        this.userRepository = userRepository;
        this.userService = userService;
        this.merchantService = merchantService;
        this.adminRepository = adminRepository;
        this.merchantRepository = merchantRepository;
        this.deliveryPersonRepository = deliveryPersonRepository;
        this.passwordEncoder = passwordEncoder;
        this.authTokenService = authTokenService;
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody final LoginRequest loginRequest,
            final HttpServletRequest request, final HttpServletResponse response) {
        final AppUser user = userRepository.findByEmail(loginRequest.getEmail());
        if (user == null || !passwordMatches(loginRequest.getPassword(), user.getPassword())) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Invalid credentials");
        }
        final String role = resolveRole(user);
        authenticateSession(user, role, request, response);
        return ResponseEntity.ok(buildAuthResponse("Login successful", user, role));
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
        authTokenService.issueEmailVerification(createdUser);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(buildAuthResponse("Registration successful", createdUser, role));
    }

    @PostMapping("/verify-email")
    public ResponseEntity<Void> verifyEmail(@RequestBody final TokenRequest request) {
        authTokenService.verifyEmail(request.getToken());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/verify-email/request")
    public ResponseEntity<Void> requestEmailVerification(final Authentication authentication) {
        final AppUser user = authentication == null ? null : userRepository.findByEmail(authentication.getName());
        if (user == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        authTokenService.issueEmailVerification(user);
        return ResponseEntity.accepted().build();
    }

    @PostMapping("/password-reset/request")
    public ResponseEntity<Void> requestPasswordReset(@RequestBody final EmailRequest request) {
        authTokenService.issuePasswordReset(request.getEmail());
        return ResponseEntity.accepted().build();
    }

    @PostMapping("/password-reset/confirm")
    public ResponseEntity<Void> confirmPasswordReset(@RequestBody final PasswordResetConfirmRequest request) {
        authTokenService.resetPassword(request.getToken(), request.getPassword());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/delivery-invitations/accept")
    public ResponseEntity<Integer> acceptDeliveryInvitation(
            @RequestBody final DeliveryInvitationAcceptRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(authTokenService.acceptDeliveryInvitation(request));
    }

    @GetMapping("/me")
    public ResponseEntity<?> me(final Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Not authenticated");
        }
        final AppUser user = userRepository.findByEmail(authentication.getName());
        if (user == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Not authenticated");
        }
        return ResponseEntity.ok(buildAuthResponse("Session active", user, resolveRole(user)));
    }

    @GetMapping("/csrf")
    public Map<String, String> csrf(final CsrfToken csrfToken) {
        return Map.of(
                "token", csrfToken.getToken(),
                "headerName", csrfToken.getHeaderName(),
                "parameterName", csrfToken.getParameterName());
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(final HttpServletRequest request) {
        if (request.getSession(false) != null) {
            request.getSession(false).invalidate();
        }
        SecurityContextHolder.clearContext();
        return ResponseEntity.noContent().build();
    }

    private AuthResponse buildAuthResponse(final String message, final AppUser user, final String role) {
        return new AuthResponse(
                message,
                role,
                userService.get(user.getUserId()),
                resolveMerchantId(user),
                resolveShopName(user),
                resolveShopStatus(user),
                resolveReviewNote(user),
                resolveDeliveryPersonId(user)
        );
    }

    private boolean passwordMatches(final String rawPassword, final String storedPassword) {
        return storedPassword != null && storedPassword.startsWith("$2")
                && passwordEncoder.matches(rawPassword, storedPassword);
    }

    private String resolveRole(final AppUser user) {
        if (adminRepository.findFirstByUser(user) != null) {
            return "admin";
        }
        if (merchantRepository.findFirstByUser(user) != null) {
            return "merchant";
        }
        if (deliveryPersonRepository.findFirstByUser(user) != null) {
            return "deliveryman";
        }
        return "user";
    }

    private String normalizeRole(final String role) {
        if ("merchant".equalsIgnoreCase(role)) {
            return "merchant";
        }
        return "user";
    }

    private void authenticateSession(final AppUser user, final String role,
            final HttpServletRequest request, final HttpServletResponse response) {
        final UsernamePasswordAuthenticationToken authentication =
                UsernamePasswordAuthenticationToken.authenticated(
                        user.getEmail(),
                        null,
                        List.of(new SimpleGrantedAuthority("ROLE_" + role.toUpperCase(Locale.ROOT))));
        final var securityContext = SecurityContextHolder.createEmptyContext();
        securityContext.setAuthentication(authentication);
        SecurityContextHolder.setContext(securityContext);
        securityContextRepository.saveContext(securityContext, request, response);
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

    private Integer resolveDeliveryPersonId(final AppUser user) {
        final DeliveryPerson deliveryPerson = deliveryPersonRepository.findFirstByUser(user);
        return deliveryPerson == null ? null : deliveryPerson.getDeliveryPersonId();
    }
}
