package ru.kroblus.my_mall.service.auth;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class AuthTokenCleanupJob {

    private final AuthTokenService authTokenService;

    public AuthTokenCleanupJob(final AuthTokenService authTokenService) {
        this.authTokenService = authTokenService;
    }

    @Scheduled(cron = "${app.auth.token-cleanup-cron:0 30 3 * * *}")
    public void purgeExpiredTokens() {
        authTokenService.purgeExpiredTokens();
    }
}
