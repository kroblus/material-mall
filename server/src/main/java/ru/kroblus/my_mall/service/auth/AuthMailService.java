package ru.kroblus.my_mall.service.auth;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class AuthMailService {

    private static final Logger LOGGER = LoggerFactory.getLogger(AuthMailService.class);

    private final JavaMailSender mailSender;
    private final boolean enabled;
    private final boolean logLinks;
    private final String from;
    private final String frontendUrl;

    public AuthMailService(
            final ObjectProvider<JavaMailSender> mailSenderProvider,
            @Value("${app.mail.enabled:false}") final boolean enabled,
            @Value("${app.mail.log-links:false}") final boolean logLinks,
            @Value("${app.mail.from:no-reply@example.com}") final String from,
            @Value("${app.frontend-url:http://localhost:3000}") final String frontendUrl) {
        this.mailSender = mailSenderProvider.getIfAvailable();
        this.enabled = enabled;
        this.logLinks = logLinks;
        this.from = from;
        this.frontendUrl = frontendUrl;
    }

    public void sendEmailVerification(final String email, final String token) {
        send(email, "Verify your Online Stone email",
                "Verify your email: " + frontendUrl + "/verify-email?token=" + token);
    }

    public void sendPasswordReset(final String email, final String token) {
        send(email, "Reset your Online Stone password",
                "Reset your password: " + frontendUrl + "/reset-password?token=" + token);
    }

    public void sendDeliveryInvitation(final String email, final String token) {
        send(email, "Accept your Online Stone delivery invitation",
                "Accept the delivery invitation: " + frontendUrl + "/delivery-invitation?token=" + token);
    }

    private void send(final String recipient, final String subject, final String body) {
        if (enabled) {
            if (mailSender == null) {
                throw new IllegalStateException("SMTP is enabled but JavaMailSender is unavailable");
            }
            final SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(from);
            message.setTo(recipient);
            message.setSubject(subject);
            message.setText(body);
            mailSender.send(message);
        }
        if (logLinks) {
            LOGGER.info("Development auth link for {}: {}", recipient, body);
        }
    }
}
