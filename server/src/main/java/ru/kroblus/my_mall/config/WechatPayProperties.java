package ru.kroblus.my_mall.config;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

@Getter
@Setter
@Validated
@ConfigurationProperties(prefix = "app.wechat-pay")
public class WechatPayProperties {

    private boolean enabled;

    @NotBlank
    private String merchantId;

    @NotBlank
    private String appId;

    @NotBlank
    private String merchantSerialNumber;

    @NotBlank
    private String merchantPrivateKeyPath;

    @NotBlank
    private String wechatPayPublicKeyId;

    @NotBlank
    private String wechatPayPublicKeyPath;

    @NotBlank
    private String apiV3Key;

    @NotBlank
    private String notifyUrl;

    @NotBlank
    private String storefrontUrl;

    @NotBlank
    private String platformMerchantName;

    private String apiBaseUrl = "https://api.mch.weixin.qq.com";

    private String deviceId = "ONLINE_STONE_WEB";
}
