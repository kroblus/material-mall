package ru.kroblus.my_mall.service.payment;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.KeyFactory;
import java.security.PublicKey;
import java.security.spec.X509EncodedKeySpec;
import java.util.Base64;
import javax.crypto.Cipher;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;
import ru.kroblus.my_mall.config.WechatPayProperties;

@Component
@ConditionalOnProperty(prefix = "app.wechat-pay", name = "enabled", havingValue = "true")
public class WechatPaySensitiveDataEncryptor {

    private static final String OAEP_TRANSFORMATION = "RSA/ECB/OAEPWithSHA-1AndMGF1Padding";
    private final PublicKey wechatPayPublicKey;

    public WechatPaySensitiveDataEncryptor(final WechatPayProperties properties) {
        this.wechatPayPublicKey = loadPublicKey(properties.getWechatPayPublicKeyPath());
    }

    public String encrypt(final String plaintext) {
        try {
            final Cipher cipher = Cipher.getInstance(OAEP_TRANSFORMATION);
            cipher.init(Cipher.ENCRYPT_MODE, wechatPayPublicKey);
            return Base64.getEncoder().encodeToString(
                    cipher.doFinal(plaintext.getBytes(StandardCharsets.UTF_8))
            );
        } catch (Exception exception) {
            throw new IllegalStateException("Unable to encrypt WeChat Pay sensitive data", exception);
        }
    }

    private PublicKey loadPublicKey(final String publicKeyPath) {
        try {
            final String encoded = Files.readString(Path.of(publicKeyPath), StandardCharsets.UTF_8)
                    .replace("-----BEGIN PUBLIC KEY-----", "")
                    .replace("-----END PUBLIC KEY-----", "")
                    .replaceAll("\\s", "");
            return KeyFactory.getInstance("RSA").generatePublic(
                    new X509EncodedKeySpec(Base64.getDecoder().decode(encoded))
            );
        } catch (Exception exception) {
            throw new IllegalStateException("Unable to load WeChat Pay public key", exception);
        }
    }
}
