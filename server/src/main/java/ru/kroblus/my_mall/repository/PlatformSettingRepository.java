package ru.kroblus.my_mall.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import ru.kroblus.my_mall.entity.PlatformSetting;

public interface PlatformSettingRepository extends JpaRepository<PlatformSetting, Integer> {

    PlatformSetting findFirstBySettingKey(String settingKey);
}
