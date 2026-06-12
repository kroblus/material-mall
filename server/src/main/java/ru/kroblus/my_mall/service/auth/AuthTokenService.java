package ru.kroblus.my_mall.service.auth;

import ru.kroblus.my_mall.service.user.UserService;
import ru.kroblus.my_mall.service.delivery.DeliveryPersonService;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.OffsetDateTime;
import java.util.HexFormat;
import java.util.List;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import ru.kroblus.my_mall.dto.DeliveryPersonDTO;
import ru.kroblus.my_mall.dto.UserDTO;
import ru.kroblus.my_mall.dto.request.DeliveryInvitationAcceptRequest;
import ru.kroblus.my_mall.dto.request.DeliveryInvitationRequest;
import ru.kroblus.my_mall.entity.AppUser;
import ru.kroblus.my_mall.entity.AuthToken;
import ru.kroblus.my_mall.repository.AuthTokenRepository;
import ru.kroblus.my_mall.repository.UserRepository;

@Service
public class AuthTokenService {

    private static final Logger LOGGER = LoggerFactory.getLogger(AuthTokenService.class);

    public static final String EMAIL_VERIFICATION = "EMAIL_VERIFICATION";
    public static final String PASSWORD_RESET = "PASSWORD_RESET";
    public static final String DELIVERY_INVITATION = "DELIVERY_INVITATION";

    private final AuthTokenRepository tokenRepository;
    private final UserRepository userRepository;
    private final UserService userService;
    private final DeliveryPersonService deliveryPersonService;
    private final PasswordEncoder passwordEncoder;
    private final AuthMailService mailService;

    public AuthTokenService(final AuthTokenRepository tokenRepository,
            final UserRepository userRepository,
            final UserService userService,
            final DeliveryPersonService deliveryPersonService,
            final PasswordEncoder passwordEncoder,
            final AuthMailService mailService) {
        this.tokenRepository = tokenRepository;
        this.userRepository = userRepository;
        this.userService = userService;
        this.deliveryPersonService = deliveryPersonService;
        this.passwordEncoder = passwordEncoder;
        this.mailService = mailService;
    }

    @Transactional
    public void issueEmailVerification(final AppUser user) {
        if (Boolean.TRUE.equals(user.getEmailVerified())) return;
        final String token = issue(EMAIL_VERIFICATION, user.getEmail(), user, null, null, 24);
        mailService.sendEmailVerification(user.getEmail(), token);
    }

    @Transactional
    public void verifyEmail(final String token) {
        final AuthToken authToken = requireToken(token, EMAIL_VERIFICATION);
        final AppUser user = authToken.getUser();
        if (user == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "verification user not found");
        }
        user.setEmailVerified(true);
        user.setEmailVerifiedAt(OffsetDateTime.now());
        userRepository.save(user);
        consume(authToken);
    }

    @Transactional
    public void issuePasswordReset(final String email) {
        final AppUser user = email == null ? null : userRepository.findFirstByEmailIgnoreCase(email);
        if (user == null) return;
        final String token = issue(PASSWORD_RESET, user.getEmail(), user, null, null, 1);
        try {
            mailService.sendPasswordReset(user.getEmail(), token);
        } catch (final RuntimeException exception) {
            LOGGER.error("Password reset email could not be sent", exception);
        }
    }

    @Transactional
    public void resetPassword(final String token, final String password) {
        validatePassword(password);
        final AuthToken authToken = requireToken(token, PASSWORD_RESET);
        final AppUser user = authToken.getUser();
        if (user == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "reset user not found");
        }
        user.setPassword(passwordEncoder.encode(password));
        userRepository.save(user);
        consume(authToken);
    }

    @Transactional
    public void issueDeliveryInvitation(final DeliveryInvitationRequest request) {
        if (request == null || request.getEmail() == null || request.getEmail().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "delivery invitation email is required");
        }
        if (userRepository.existsByEmailIgnoreCase(request.getEmail())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "email already exists");
        }
        final String token = issue(DELIVERY_INVITATION, request.getEmail(), null,
                request.getFirstName(), request.getLastName(), 48);
        mailService.sendDeliveryInvitation(request.getEmail(), token);
    }

    @Transactional
    public Integer acceptDeliveryInvitation(final DeliveryInvitationAcceptRequest request) {
        if (request == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "delivery invitation is required");
        }
        validatePassword(request.getPassword());
        final AuthToken authToken = requireToken(request.getToken(), DELIVERY_INVITATION);
        if (userRepository.existsByEmailIgnoreCase(authToken.getEmail())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "email already exists");
        }
        final UserDTO user = new UserDTO();
        user.setEmail(authToken.getEmail());
        user.setFirstName(authToken.getFirstName());
        user.setLastName(authToken.getLastName());
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setPhoneNumber(request.getPhoneNumber());
        user.setAddress(request.getAddress());
        user.setCreatedAt(OffsetDateTime.now());
        final Integer userId = userService.create(user);
        final AppUser createdUser = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "user not found"));
        createdUser.setEmailVerified(true);
        createdUser.setEmailVerifiedAt(OffsetDateTime.now());
        userRepository.save(createdUser);

        final DeliveryPersonDTO deliveryPerson = new DeliveryPersonDTO();
        deliveryPerson.setUser(userId);
        deliveryPerson.setActive(true);
        deliveryPersonService.create(deliveryPerson);
        consume(authToken);
        return userId;
    }

    @Transactional
    public int purgeExpiredTokens() {
        final List<AuthToken> expired = tokenRepository
                .findAllByConsumedAtIsNullAndExpiresAtBefore(OffsetDateTime.now());
        tokenRepository.deleteAll(expired);
        return expired.size();
    }

    private String issue(final String purpose, final String email, final AppUser user,
            final String firstName, final String lastName, final int hours) {
        tokenRepository.findAllByEmailIgnoreCaseAndPurposeAndConsumedAtIsNull(email, purpose)
                .forEach(this::consume);
        final String rawToken = UUID.randomUUID() + "." + UUID.randomUUID();
        final AuthToken token = new AuthToken();
        token.setPurpose(purpose);
        token.setTokenHash(hash(rawToken));
        token.setEmail(email.trim().toLowerCase());
        token.setFirstName(firstName);
        token.setLastName(lastName);
        token.setCreatedAt(OffsetDateTime.now());
        token.setExpiresAt(OffsetDateTime.now().plusHours(hours));
        token.setUser(user);
        tokenRepository.save(token);
        return rawToken;
    }

    private AuthToken requireToken(final String rawToken, final String purpose) {
        if (rawToken == null || rawToken.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "token is required");
        }
        final AuthToken token = tokenRepository
                .findFirstByTokenHashAndPurposeAndConsumedAtIsNull(hash(rawToken), purpose);
        if (token == null || token.getExpiresAt().isBefore(OffsetDateTime.now())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "token is invalid or expired");
        }
        return token;
    }

    private void consume(final AuthToken token) {
        token.setConsumedAt(OffsetDateTime.now());
        tokenRepository.save(token);
    }

    private void validatePassword(final String password) {
        if (password == null || password.length() < 8) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "password must contain at least 8 characters");
        }
    }

    private String hash(final String value) {
        try {
            return HexFormat.of().formatHex(
                    MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (final NoSuchAlgorithmException exception) {
            throw new IllegalStateException("SHA-256 unavailable", exception);
        }
    }
}
