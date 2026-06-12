package ru.kroblus.my_mall.service.notification;

import java.time.OffsetDateTime;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ru.kroblus.my_mall.dto.response.NotificationDTO;
import ru.kroblus.my_mall.entity.AppUser;
import ru.kroblus.my_mall.entity.Notification;
import ru.kroblus.my_mall.entity.Product;
import ru.kroblus.my_mall.exception.NotFoundException;
import ru.kroblus.my_mall.repository.NotificationRepository;
import ru.kroblus.my_mall.repository.UserRepository;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;

    public NotificationService(final NotificationRepository notificationRepository,
            final UserRepository userRepository) {
        this.notificationRepository = notificationRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public List<NotificationDTO> findForUser(final String email) {
        final AppUser user = requireUser(email);
        return notificationRepository.findAllByUserAndArchivedAtIsNullOrderByCreatedAtDesc(user).stream()
                .map(this::mapToDTO)
                .toList();
    }

    @Transactional
    public NotificationDTO markRead(final String email, final Integer notificationId) {
        final Notification notification = requireOwnedNotification(email, notificationId);
        if (notification.getReadAt() == null) {
            notification.setReadAt(OffsetDateTime.now());
        }
        return mapToDTO(notificationRepository.save(notification));
    }

    @Transactional
    public NotificationDTO archive(final String email, final Integer notificationId) {
        final Notification notification = requireOwnedNotification(email, notificationId);
        notification.setArchivedAt(OffsetDateTime.now());
        return mapToDTO(notificationRepository.save(notification));
    }

    @Transactional
    public void create(final AppUser user, final String type, final String title, final String message) {
        if (user == null) {
            return;
        }
        final Notification notification = new Notification();
        notification.setUser(user);
        notification.setType(type);
        notification.setTitle(title);
        notification.setMessage(message);
        notification.setCreatedAt(OffsetDateTime.now());
        notificationRepository.save(notification);
    }

    public void notifyLowStockIfNeeded(final Product product) {
        final int stock = product.getStockQuantity() == null ? 0 : product.getStockQuantity();
        final int threshold = product.getLowStockThreshold() == null ? 10 : product.getLowStockThreshold();
        if (stock < threshold && !Boolean.TRUE.equals(product.getLowStockAlertActive())) {
            product.setLowStockAlertActive(true);
            if (product.getMerchant() != null) {
                create(
                        product.getMerchant().getUser(),
                        "LOW_STOCK",
                        "Low stock alert",
                        product.getProductName() + " has " + stock + " items remaining."
                );
            }
        } else if (stock >= threshold) {
            product.setLowStockAlertActive(false);
        }
    }

    private Notification requireOwnedNotification(final String email, final Integer notificationId) {
        final AppUser user = requireUser(email);
        return notificationRepository.findById(notificationId)
                .filter(notification -> notification.getUser().getUserId().equals(user.getUserId()))
                .orElseThrow(() -> new NotFoundException("notification not found"));
    }

    private AppUser requireUser(final String email) {
        final AppUser user = userRepository.findByEmail(email);
        if (user == null) {
            throw new NotFoundException("user not found");
        }
        return user;
    }

    private NotificationDTO mapToDTO(final Notification notification) {
        return new NotificationDTO(
                notification.getNotificationId(),
                notification.getType(),
                notification.getTitle(),
                notification.getMessage(),
                notification.getCreatedAt(),
                notification.getReadAt(),
                notification.getArchivedAt()
        );
    }
}
