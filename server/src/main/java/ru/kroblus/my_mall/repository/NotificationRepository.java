package ru.kroblus.my_mall.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import ru.kroblus.my_mall.entity.AppUser;
import ru.kroblus.my_mall.entity.Notification;

public interface NotificationRepository extends JpaRepository<Notification, Integer> {

    List<Notification> findAllByUserAndArchivedAtIsNullOrderByCreatedAtDesc(AppUser user);
}
