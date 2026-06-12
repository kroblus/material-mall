package ru.kroblus.my_mall.service.user;

import java.util.List;
import java.util.regex.Pattern;
import org.springframework.data.domain.Sort;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ru.kroblus.my_mall.entity.Admin;
import ru.kroblus.my_mall.entity.Cart;
import ru.kroblus.my_mall.entity.DeliveryPerson;
import ru.kroblus.my_mall.entity.Merchant;
import ru.kroblus.my_mall.entity.Order;
import ru.kroblus.my_mall.entity.ProductReview;
import ru.kroblus.my_mall.entity.AppUser;
import ru.kroblus.my_mall.dto.UserDTO;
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
import ru.kroblus.my_mall.exception.NotFoundException;
import ru.kroblus.my_mall.exception.ReferencedWarning;


@Service
public class UserService {

    private static final Pattern BCRYPT_HASH_PATTERN =
            Pattern.compile("^\\$2[aby]\\$\\d{2}\\$[./A-Za-z0-9]{53}$");

    private final UserRepository usersRepository;
    private final CartRepository cartsRepository;
    private final OrderRepository ordersRepository;
    private final ProductReviewRepository userReviewsRepository;
    private final AdminRepository adminRepository;
    private final MerchantRepository merchantRepository;
    private final DeliveryPersonRepository deliveryPersonRepository;
    private final DeliveryPackageRepository deliveryPackageRepository;
    private final ProductRepository productsRepository;
    private final ProductFavoriteRepository productFavoriteRepository;
    private final ProductHistoryRepository productHistoryRepository;
    private final PasswordEncoder passwordEncoder;

    public UserService(final UserRepository usersRepository,
            final CartRepository cartsRepository, final OrderRepository ordersRepository,
            final ProductReviewRepository userReviewsRepository,
            final AdminRepository adminRepository, final MerchantRepository merchantRepository,
            final DeliveryPersonRepository deliveryPersonRepository,
            final DeliveryPackageRepository deliveryPackageRepository,
            final ProductRepository productsRepository,
            final ProductFavoriteRepository productFavoriteRepository,
            final ProductHistoryRepository productHistoryRepository,
            final PasswordEncoder passwordEncoder) {
        this.usersRepository = usersRepository;
        this.cartsRepository = cartsRepository;
        this.ordersRepository = ordersRepository;
        this.userReviewsRepository = userReviewsRepository;
        this.adminRepository = adminRepository;
        this.merchantRepository = merchantRepository;
        this.deliveryPersonRepository = deliveryPersonRepository;
        this.deliveryPackageRepository = deliveryPackageRepository;
        this.productsRepository = productsRepository;
        this.productFavoriteRepository = productFavoriteRepository;
        this.productHistoryRepository = productHistoryRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public List<UserDTO> findAll() {
        final List<AppUser> userses = usersRepository.findAll(Sort.by("userId"));
        return userses.stream()
                .map(users -> mapToDTO(users, new UserDTO()))
                .toList();
    }

    public UserDTO get(final Integer userId) {
        return usersRepository.findById(userId)
                .map(users -> mapToDTO(users, new UserDTO()))
                .orElseThrow(NotFoundException::new);
    }

    public Integer create(final UserDTO usersDTO) {
        final AppUser users = new AppUser();
        mapToEntity(usersDTO, users);
        return usersRepository.save(users).getUserId();
    }

    public void update(final Integer userId, final UserDTO usersDTO) {
        final AppUser users = usersRepository.findById(userId)
                .orElseThrow(NotFoundException::new);
        final String previousEmail = users.getEmail();
        mapToEntity(usersDTO, users);
        if (previousEmail != null && users.getEmail() != null
                && !previousEmail.equalsIgnoreCase(users.getEmail())) {
            users.setEmailVerified(false);
            users.setEmailVerifiedAt(null);
        }
        usersRepository.save(users);
    }

    @Transactional
    public void delete(final Integer userId) {
        final AppUser users = usersRepository.findById(userId)
                .orElseThrow(NotFoundException::new);
        final Admin userAdmin = adminRepository.findFirstByUser(users);
        if (userAdmin != null) {
            adminRepository.delete(userAdmin);
        }
        final Merchant userMerchant = merchantRepository.findFirstByUser(users);
        if (userMerchant != null) {
            merchantRepository.delete(userMerchant);
        }
        final DeliveryPerson userDeliveryPerson = deliveryPersonRepository.findFirstByUser(users);
        if (userDeliveryPerson != null) {
            deliveryPersonRepository.delete(userDeliveryPerson);
        }
        productFavoriteRepository.deleteAllByUser(users);
        productHistoryRepository.deleteAllByUser(users);
        usersRepository.delete(users);
    }

    private UserDTO mapToDTO(final AppUser users, final UserDTO usersDTO) {
        usersDTO.setUserId(users.getUserId());
        usersDTO.setFirstName(users.getFirstName());
        usersDTO.setLastName(users.getLastName());
        usersDTO.setEmail(users.getEmail());
        usersDTO.setAddress(users.getAddress());
        usersDTO.setPhoneNumber(users.getPhoneNumber());
        usersDTO.setCreatedAt(users.getCreatedAt());
        usersDTO.setEmailVerified(Boolean.TRUE.equals(users.getEmailVerified()));
        usersDTO.setEmailVerifiedAt(users.getEmailVerifiedAt());
        return usersDTO;
    }

    private AppUser mapToEntity(final UserDTO usersDTO, final AppUser users) {
        users.setFirstName(usersDTO.getFirstName());
        users.setLastName(usersDTO.getLastName());
        users.setEmail(usersDTO.getEmail());
        if (usersDTO.getPassword() != null && !usersDTO.getPassword().isBlank()) {
            users.setPassword(normalizePassword(usersDTO.getPassword()));
        }
        users.setAddress(usersDTO.getAddress());
        users.setPhoneNumber(usersDTO.getPhoneNumber());
        users.setCreatedAt(usersDTO.getCreatedAt());
        return users;
    }

    private String normalizePassword(final String password) {
        return BCRYPT_HASH_PATTERN.matcher(password).matches()
                ? password
                : passwordEncoder.encode(password);
    }

    public boolean emailExists(final String email) {
        return usersRepository.existsByEmailIgnoreCase(email);
    }

    public ReferencedWarning getReferencedWarning(final Integer userId) {
        final ReferencedWarning referencedWarning = new ReferencedWarning();
        final AppUser users = usersRepository.findById(userId)
                .orElseThrow(NotFoundException::new);
        final Cart userCarts = cartsRepository.findFirstByUser(users);
        if (userCarts != null) {
            referencedWarning.setKey("users.carts.user.referenced");
            referencedWarning.addParam(userCarts.getCartId());
            return referencedWarning;
        }
        final Order userOrders = ordersRepository.findFirstByUser(users);
        if (userOrders != null) {
            referencedWarning.setKey("users.orders.user.referenced");
            referencedWarning.addParam(userOrders.getOrderId());
            return referencedWarning;
        }
        final ProductReview userUserReviews = userReviewsRepository.findFirstByUser(users);
        if (userUserReviews != null) {
            referencedWarning.setKey("users.userReviews.user.referenced");
            referencedWarning.addParam(userUserReviews.getReviewId());
            return referencedWarning;
        }
        final Admin userAdmin = adminRepository.findFirstByUser(users);
        if (userAdmin != null) {
            return null;
        }
        final Merchant userMerchant = merchantRepository.findFirstByUser(users);
        if (userMerchant != null && productsRepository.findFirstByMerchant(userMerchant) != null) {
            referencedWarning.setKey("users.merchant.products.referenced");
            referencedWarning.addParam(userMerchant.getMerchantId());
            return referencedWarning;
        }
        final DeliveryPerson userDeliveryPerson = deliveryPersonRepository.findFirstByUser(users);
        if (userDeliveryPerson != null && deliveryPackageRepository.findFirstByDeliveryPerson(userDeliveryPerson) != null) {
            referencedWarning.setKey("users.deliveryPerson.packages.referenced");
            referencedWarning.addParam(userDeliveryPerson.getDeliveryPersonId());
            return referencedWarning;
        }
        return null;
    }

}
