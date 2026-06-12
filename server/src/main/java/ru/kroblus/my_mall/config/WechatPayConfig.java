package ru.kroblus.my_mall.config;

import com.wechat.pay.java.core.Config;
import com.wechat.pay.java.core.RSAPublicKeyConfig;
import com.wechat.pay.java.core.http.DefaultHttpClientBuilder;
import com.wechat.pay.java.core.http.HttpClient;
import com.wechat.pay.java.core.notification.NotificationParser;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
@ConditionalOnProperty(prefix = "app.wechat-pay", name = "enabled", havingValue = "true")
@EnableConfigurationProperties(WechatPayProperties.class)
public class WechatPayConfig {

    @Bean
    public Config wechatPaySdkConfig(final WechatPayProperties properties) {
        return new RSAPublicKeyConfig.Builder()
                .merchantId(properties.getMerchantId())
                .privateKeyFromPath(properties.getMerchantPrivateKeyPath())
                .merchantSerialNumber(properties.getMerchantSerialNumber())
                .publicKeyFromPath(properties.getWechatPayPublicKeyPath())
                .publicKeyId(properties.getWechatPayPublicKeyId())
                .apiV3Key(properties.getApiV3Key())
                .build();
    }

    @Bean
    public HttpClient wechatPayHttpClient(final Config wechatPaySdkConfig) {
        return new DefaultHttpClientBuilder()
                .config(wechatPaySdkConfig)
                .enableRetryMultiDomain()
                .build();
    }

    @Bean
    public NotificationParser wechatPayNotificationParser(final Config wechatPaySdkConfig) {
        return new NotificationParser((RSAPublicKeyConfig) wechatPaySdkConfig);
    }
}
