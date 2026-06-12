package ru.kroblus.my_mall.service.merchant;

import ru.kroblus.my_mall.service.notification.NotificationService;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.server.ResponseStatusException;
import ru.kroblus.my_mall.entity.AppUser;
import ru.kroblus.my_mall.entity.Merchant;
import ru.kroblus.my_mall.repository.MerchantRepository;
import ru.kroblus.my_mall.repository.UserRepository;

@ExtendWith(MockitoExtension.class)
class MerchantServiceTest {

    @Mock private MerchantRepository merchantRepository;
    @Mock private UserRepository userRepository;
    @Mock private NotificationService notificationService;

    private MerchantService merchantService;

    @BeforeEach
    void setUp() {
        merchantService = new MerchantService(merchantRepository, userRepository, notificationService);
    }

    @Test
    void completedPaymentOnboardingRequiresSubMerchantId() {
        final Merchant merchant = merchant();
        when(merchantRepository.findById(7)).thenReturn(Optional.of(merchant));

        assertThatThrownBy(() -> merchantService.updatePaymentOnboardingStatus(7, "COMPLETED", " "))
                .isInstanceOf(ResponseStatusException.class)
                .hasMessageContaining("sub-merchant ID is required");
    }

    @Test
    void paymentOnboardingUpdateNormalizesStatusTrimsSubMerchantIdAndNotifiesMerchant() {
        final Merchant merchant = merchant();
        when(merchantRepository.findById(7)).thenReturn(Optional.of(merchant));

        merchantService.updatePaymentOnboardingStatus(7, "completed", "  mch-123  ");

        assertThat(merchant.getPaymentOnboardingStatus()).isEqualTo("COMPLETED");
        assertThat(merchant.getWechatSubMerchantId()).isEqualTo("mch-123");
        verify(merchantRepository).save(merchant);
        verify(notificationService).create(
                merchant.getUser(),
                "PAYMENT_ONBOARDING",
                "Payment onboarding updated",
                "Your WeChat Pay onboarding status is now COMPLETED."
        );
    }

    @Test
    void rejectedPaymentOnboardingClearsBlankSubMerchantId() {
        final Merchant merchant = merchant();
        merchant.setWechatSubMerchantId("old-sub-merchant");
        when(merchantRepository.findById(7)).thenReturn(Optional.of(merchant));

        merchantService.updatePaymentOnboardingStatus(7, "REJECTED", "");

        assertThat(merchant.getPaymentOnboardingStatus()).isEqualTo("REJECTED");
        assertThat(merchant.getWechatSubMerchantId()).isNull();
    }

    private Merchant merchant() {
        final AppUser user = new AppUser();
        user.setUserId(3);
        user.setEmail("merchant@example.com");
        final Merchant merchant = new Merchant();
        merchant.setMerchantId(7);
        merchant.setShopName("Stone Atelier");
        merchant.setShopStatus("Approved");
        merchant.setUser(user);
        return merchant;
    }
}
