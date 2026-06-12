package ru.kroblus.my_mall.service.notification;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import ru.kroblus.my_mall.entity.AppUser;
import ru.kroblus.my_mall.entity.Merchant;
import ru.kroblus.my_mall.entity.Notification;
import ru.kroblus.my_mall.entity.Product;
import ru.kroblus.my_mall.repository.NotificationRepository;
import ru.kroblus.my_mall.repository.UserRepository;

@ExtendWith(MockitoExtension.class)
class NotificationServiceTest {

    @Mock private NotificationRepository notificationRepository;
    @Mock private UserRepository userRepository;

    @InjectMocks private NotificationService notificationService;

    @Test
    void lowStockAlertIsDeduplicatedUntilInventoryRecovers() {
        final AppUser user = new AppUser();
        final Merchant merchant = new Merchant();
        merchant.setUser(user);
        final Product product = new Product();
        product.setProductName("Stone bowl");
        product.setMerchant(merchant);
        product.setLowStockThreshold(10);
        product.setStockQuantity(4);

        notificationService.notifyLowStockIfNeeded(product);
        notificationService.notifyLowStockIfNeeded(product);
        verify(notificationRepository, times(1)).save(org.mockito.ArgumentMatchers.any(Notification.class));
        assertThat(product.getLowStockAlertActive()).isTrue();

        product.setStockQuantity(20);
        notificationService.notifyLowStockIfNeeded(product);
        assertThat(product.getLowStockAlertActive()).isFalse();
    }
}
