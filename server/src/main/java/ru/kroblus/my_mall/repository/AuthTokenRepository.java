package ru.kroblus.my_mall.repository;

import java.time.OffsetDateTime;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import ru.kroblus.my_mall.entity.AuthToken;

public interface AuthTokenRepository extends JpaRepository<AuthToken, Integer> {

    AuthToken findFirstByTokenHashAndPurposeAndConsumedAtIsNull(String tokenHash, String purpose);

    List<AuthToken> findAllByEmailIgnoreCaseAndPurposeAndConsumedAtIsNull(String email, String purpose);

    List<AuthToken> findAllByConsumedAtIsNullAndExpiresAtBefore(OffsetDateTime expiresAt);
}
