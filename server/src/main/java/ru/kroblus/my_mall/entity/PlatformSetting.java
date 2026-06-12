package ru.kroblus.my_mall.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.OffsetDateTime;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "platform_settings")
@Getter
@Setter
public class PlatformSetting {

    @Id
    @Column(nullable = false, updatable = false)
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer platformSettingId;

    @Column(nullable = false, unique = true, length = 80)
    private String settingKey;

    @Column(nullable = false, length = 255)
    private String settingValue;

    @Column(nullable = false)
    private OffsetDateTime updatedAt;
}
