package ru.kroblus.my_mall.service.user;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;
import ru.kroblus.my_mall.dto.UserDTO;
import ru.kroblus.my_mall.entity.AppUser;
import ru.kroblus.my_mall.repository.AdminRepository;
import ru.kroblus.my_mall.repository.CartRepository;
import ru.kroblus.my_mall.repository.DeliveryPackageRepository;
import ru.kroblus.my_mall.repository.DeliveryPersonRepository;
import ru.kroblus.my_mall.repository.MerchantRepository;
import ru.kroblus.my_mall.repository.OrderRepository;
import ru.kroblus.my_mall.repository.ProductFavoriteRepository;
import ru.kroblus.my_mall.repository.ProductHistoryRepository;
import ru.kroblus.my_mall.repository.ProductRepository;
import ru.kroblus.my_mall.repository.ProductReviewRepository;
import ru.kroblus.my_mall.repository.UserRepository;

@ExtendWith(MockitoExtension.class)
class UserServiceTest {

    @Mock private UserRepository userRepository;
    @Mock private CartRepository cartRepository;
    @Mock private OrderRepository orderRepository;
    @Mock private ProductReviewRepository productReviewRepository;
    @Mock private AdminRepository adminRepository;
    @Mock private MerchantRepository merchantRepository;
    @Mock private DeliveryPersonRepository deliveryPersonRepository;
    @Mock private DeliveryPackageRepository deliveryPackageRepository;
    @Mock private ProductRepository productRepository;
    @Mock private ProductFavoriteRepository productFavoriteRepository;
    @Mock private ProductHistoryRepository productHistoryRepository;
    @Mock private PasswordEncoder passwordEncoder;

    @InjectMocks private UserService userService;

    @Test
    void readDtoNeverCarriesStoredPasswordHash() {
        final AppUser user = new AppUser();
        user.setUserId(7);
        user.setEmail("buyer@example.com");
        user.setPassword("$2a$10$stored-hash");
        when(userRepository.findById(7)).thenReturn(Optional.of(user));

        final UserDTO result = userService.get(7);

        assertThat(result.getPassword()).isNull();
    }

    @Test
    void createEncodesPlaintextPasswordBeforePersisting() {
        final UserDTO userDTO = new UserDTO();
        userDTO.setEmail("buyer@example.com");
        userDTO.setPassword("plain-secret");
        when(passwordEncoder.encode("plain-secret")).thenReturn("$2a$10$encoded");
        when(userRepository.save(org.mockito.ArgumentMatchers.any(AppUser.class)))
                .thenAnswer(invocation -> {
                    final AppUser user = invocation.getArgument(0);
                    user.setUserId(12);
                    return user;
                });

        final Integer userId = userService.create(userDTO);

        assertThat(userId).isEqualTo(12);
        org.mockito.Mockito.verify(userRepository).save(org.mockito.ArgumentMatchers.argThat(user ->
                "$2a$10$encoded".equals(user.getPassword())));
    }

    @Test
    void createDoesNotReencodeBcryptPassword() {
        final String bcryptHash = "$2b$10$CWHUKZWHk2alub539EnbvOeJ/hgu0FFxzIRHDot19eCmo33C7p5EC";
        final UserDTO userDTO = new UserDTO();
        userDTO.setEmail("buyer@example.com");
        userDTO.setPassword(bcryptHash);
        when(userRepository.save(org.mockito.ArgumentMatchers.any(AppUser.class)))
                .thenAnswer(invocation -> {
                    final AppUser user = invocation.getArgument(0);
                    user.setUserId(13);
                    return user;
                });

        userService.create(userDTO);

        org.mockito.Mockito.verify(passwordEncoder, org.mockito.Mockito.never())
                .encode(org.mockito.ArgumentMatchers.anyString());
        org.mockito.Mockito.verify(userRepository).save(org.mockito.ArgumentMatchers.argThat(user ->
                bcryptHash.equals(user.getPassword())));
    }
}
