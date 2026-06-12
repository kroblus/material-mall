package ru.kroblus.my_mall.service.merchant;

import ru.kroblus.my_mall.service.notification.NotificationService;
import java.util.List;
import java.time.OffsetDateTime;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import ru.kroblus.my_mall.entity.Merchant;
import ru.kroblus.my_mall.entity.AppUser;
import ru.kroblus.my_mall.dto.MerchantDTO;
import ru.kroblus.my_mall.repository.MerchantRepository;
import ru.kroblus.my_mall.repository.UserRepository;
import ru.kroblus.my_mall.exception.NotFoundException;


@Service
public class MerchantService {

    private final MerchantRepository merchantRepository;
    private final UserRepository usersRepository;
    private final NotificationService notificationService;

    public MerchantService(final MerchantRepository merchantRepository,
            final UserRepository usersRepository,
            final NotificationService notificationService) {
        this.merchantRepository = merchantRepository;
        this.usersRepository = usersRepository;
        this.notificationService = notificationService;
    }

    public List<MerchantDTO> findAll() {
        final List<Merchant> merchants = merchantRepository.findAll(Sort.by("merchantId"));
        return merchants.stream()
                .map(merchant -> mapToDTO(merchant, new MerchantDTO()))
                .toList();
    }

    public MerchantDTO get(final Integer merchantId) {
        return merchantRepository.findById(merchantId)
                .map(merchant -> mapToDTO(merchant, new MerchantDTO()))
                .orElseThrow(NotFoundException::new);
    }

    public MerchantDTO getByUser(final Integer userId) {
        final AppUser user = usersRepository.findById(userId)
                .orElseThrow(() -> new NotFoundException("user not found"));
        final Merchant merchant = merchantRepository.findFirstByUser(user);
        if (merchant == null) {
            throw new NotFoundException("merchant not found");
        }
        return mapToDTO(merchant, new MerchantDTO());
    }

    public MerchantDTO getByEmail(final String email) {
        final AppUser user = usersRepository.findByEmail(email);
        if (user == null) {
            throw new NotFoundException("user not found");
        }
        final Merchant merchant = merchantRepository.findFirstByUser(user);
        if (merchant == null) {
            throw new NotFoundException("merchant not found");
        }
        return mapToDTO(merchant, new MerchantDTO());
    }

    public Integer create(final MerchantDTO merchantDTO) {
        final Merchant merchant = new Merchant();
        mapToEntity(merchantDTO, merchant);
        if (merchant.getShopStatus() == null || merchant.getShopStatus().isBlank()) {
            merchant.setShopStatus("Pending");
        }
        if (merchant.getSubmittedAt() == null) {
            merchant.setSubmittedAt(OffsetDateTime.now());
        }
        return merchantRepository.save(merchant).getMerchantId();
    }

    public void update(final Integer merchantId, final MerchantDTO merchantDTO) {
        final Merchant merchant = merchantRepository.findById(merchantId)
                .orElseThrow(NotFoundException::new);
        mapToEntity(merchantDTO, merchant);
        merchantRepository.save(merchant);
    }

    public void updateStatus(final Integer merchantId, final String status, final String reviewNote) {
        final Merchant merchant = merchantRepository.findById(merchantId)
                .orElseThrow(NotFoundException::new);
        applyReviewStatus(merchant, status, reviewNote);
        merchantRepository.save(merchant);
        notificationService.create(
                merchant.getUser(),
                "MERCHANT_REVIEW",
                "Merchant review updated",
                "Your shop application is now " + merchant.getShopStatus() + "."
        );
    }

    public void updatePaymentOnboardingStatus(
            final Integer merchantId,
            final String status,
            final String wechatSubMerchantId) {
        final Merchant merchant = merchantRepository.findById(merchantId)
                .orElseThrow(NotFoundException::new);
        final String nextStatus = status == null ? "" : status.toUpperCase();
        if (!List.of("NOT_STARTED", "PENDING", "COMPLETED", "REJECTED").contains(nextStatus)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "invalid payment onboarding status");
        }
        final String nextSubMerchantId = wechatSubMerchantId == null
                ? merchant.getWechatSubMerchantId()
                : wechatSubMerchantId.trim();
        if ("COMPLETED".equals(nextStatus)
                && (nextSubMerchantId == null || nextSubMerchantId.isBlank())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "WeChat Pay sub-merchant ID is required for completed onboarding"
            );
        }
        if (nextSubMerchantId != null && nextSubMerchantId.length() > 32) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "WeChat Pay sub-merchant ID is too long");
        }
        merchant.setPaymentOnboardingStatus(nextStatus);
        merchant.setWechatSubMerchantId(
                nextSubMerchantId == null || nextSubMerchantId.isBlank() ? null : nextSubMerchantId);
        merchantRepository.save(merchant);
        notificationService.create(
                merchant.getUser(),
                "PAYMENT_ONBOARDING",
                "Payment onboarding updated",
                "Your WeChat Pay onboarding status is now " + nextStatus + "."
        );
    }

    public void delete(final Integer merchantId) {
        merchantRepository.deleteById(merchantId);
    }

    private MerchantDTO mapToDTO(final Merchant merchant, final MerchantDTO merchantDTO) {
        merchantDTO.setMerchantId(merchant.getMerchantId());
        merchantDTO.setShopName(merchant.getShopName());
        merchantDTO.setShopPhone(merchant.getShopPhone());
        merchantDTO.setShopDescription(merchant.getShopDescription());
        merchantDTO.setShopStatus(normalizeStatus(merchant.getShopStatus()));
        merchantDTO.setSubmittedAt(merchant.getSubmittedAt());
        merchantDTO.setReviewedAt(merchant.getReviewedAt());
        merchantDTO.setReviewNote(merchant.getReviewNote());
        merchantDTO.setPaymentOnboardingStatus(merchant.getPaymentOnboardingStatus());
        merchantDTO.setWechatSubMerchantId(merchant.getWechatSubMerchantId());
        merchantDTO.setUser(merchant.getUser() == null ? null : merchant.getUser().getUserId());
        return merchantDTO;
    }

    private Merchant mapToEntity(final MerchantDTO merchantDTO, final Merchant merchant) {
        merchant.setShopName(merchantDTO.getShopName());
        merchant.setShopPhone(merchantDTO.getShopPhone());
        merchant.setShopDescription(merchantDTO.getShopDescription());
        merchant.setShopStatus(normalizeStatus(merchantDTO.getShopStatus()));
        merchant.setSubmittedAt(merchantDTO.getSubmittedAt());
        merchant.setReviewedAt(merchantDTO.getReviewedAt());
        merchant.setReviewNote(merchantDTO.getReviewNote());
        merchant.setPaymentOnboardingStatus(merchantDTO.getPaymentOnboardingStatus() == null
                ? (merchant.getPaymentOnboardingStatus() == null ? "NOT_STARTED" : merchant.getPaymentOnboardingStatus())
                : merchantDTO.getPaymentOnboardingStatus());
        merchant.setWechatSubMerchantId(merchantDTO.getWechatSubMerchantId());
        final AppUser user = merchantDTO.getUser() == null ? null : usersRepository.findById(merchantDTO.getUser())
                .orElseThrow(() -> new NotFoundException("user not found"));
        merchant.setUser(user);
        return merchant;
    }

    private void applyReviewStatus(final Merchant merchant, final String status, final String reviewNote) {
        final String nextStatus = normalizeStatus(status);
        merchant.setShopStatus(nextStatus);
        if ("Pending".equalsIgnoreCase(nextStatus)) {
            merchant.setSubmittedAt(OffsetDateTime.now());
            merchant.setReviewedAt(null);
            merchant.setReviewNote(null);
            return;
        }
        merchant.setReviewedAt(OffsetDateTime.now());
        merchant.setReviewNote("Rejected".equalsIgnoreCase(nextStatus) ? reviewNote : null);
    }

    private String normalizeStatus(final String status) {
        return status == null || status.isBlank() ? "Pending" : status;
    }

}
