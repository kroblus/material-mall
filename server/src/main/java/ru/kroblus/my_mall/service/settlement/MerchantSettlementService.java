package ru.kroblus.my_mall.service.settlement;

import ru.kroblus.my_mall.service.payout.WechatProfitSharingService;
import ru.kroblus.my_mall.service.payout.WechatSubsidyService;
import ru.kroblus.my_mall.service.payment.PaymentAuditService;
import ru.kroblus.my_mall.service.payment.WechatSubOrderTransaction;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.OffsetDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import ru.kroblus.my_mall.dto.response.MerchantSettlementDTO;
import ru.kroblus.my_mall.entity.AppUser;
import ru.kroblus.my_mall.entity.Coupon;
import ru.kroblus.my_mall.entity.Merchant;
import ru.kroblus.my_mall.entity.MerchantOrderGroup;
import ru.kroblus.my_mall.entity.Order;
import ru.kroblus.my_mall.entity.PaymentAttempt;
import ru.kroblus.my_mall.entity.PaymentAttemptCoupon;
import ru.kroblus.my_mall.entity.PaymentAttemptItem;
import ru.kroblus.my_mall.entity.PlatformSubsidyRecord;
import ru.kroblus.my_mall.entity.ProfitSharingRecord;
import ru.kroblus.my_mall.exception.NotFoundException;
import ru.kroblus.my_mall.repository.MerchantOrderGroupRepository;
import ru.kroblus.my_mall.repository.MerchantRepository;
import ru.kroblus.my_mall.repository.PaymentAttemptCouponRepository;
import ru.kroblus.my_mall.repository.PlatformSubsidyRecordRepository;
import ru.kroblus.my_mall.repository.ProfitSharingRecordRepository;
import ru.kroblus.my_mall.repository.UserRepository;
import ru.kroblus.my_mall.service.commerce.CouponService;
import ru.kroblus.my_mall.service.admin.PlatformSettingsService;

@Service
public class MerchantSettlementService {

    public static final String GROUP_PENDING_SHARING = "PENDING_SHARING";
    public static final String SHARING_PENDING = "PENDING";

    private final MerchantOrderGroupRepository merchantOrderGroupRepository;
    private final ProfitSharingRecordRepository profitSharingRecordRepository;
    private final PlatformSubsidyRecordRepository platformSubsidyRecordRepository;
    private final PaymentAttemptCouponRepository paymentAttemptCouponRepository;
    private final PlatformSettingsService platformSettingsService;
    private final PaymentAuditService paymentAuditService;
    private final UserRepository userRepository;
    private final MerchantRepository merchantRepository;

    public MerchantSettlementService(
            final MerchantOrderGroupRepository merchantOrderGroupRepository,
            final ProfitSharingRecordRepository profitSharingRecordRepository,
            final PlatformSubsidyRecordRepository platformSubsidyRecordRepository,
            final PaymentAttemptCouponRepository paymentAttemptCouponRepository,
            final PlatformSettingsService platformSettingsService,
            final PaymentAuditService paymentAuditService,
            final UserRepository userRepository,
            final MerchantRepository merchantRepository) {
        this.merchantOrderGroupRepository = merchantOrderGroupRepository;
        this.profitSharingRecordRepository = profitSharingRecordRepository;
        this.platformSubsidyRecordRepository = platformSubsidyRecordRepository;
        this.paymentAttemptCouponRepository = paymentAttemptCouponRepository;
        this.platformSettingsService = platformSettingsService;
        this.paymentAuditService = paymentAuditService;
        this.userRepository = userRepository;
        this.merchantRepository = merchantRepository;
    }

    @Transactional
    public void createPendingRecords(
            final PaymentAttempt paymentAttempt,
            final Order order,
            final List<PaymentAttemptItem> attemptItems,
            final List<WechatSubOrderTransaction> subOrderTransactions) {
        final Map<String, String> providerTransactionsBySubMerchant = new LinkedHashMap<>();
        subOrderTransactions.forEach(transaction -> providerTransactionsBySubMerchant.put(
                transaction.subMerchantId(),
                transaction.providerTransactionId()
        ));
        final Map<Integer, Merchant> merchants = new LinkedHashMap<>();
        final Map<Integer, BigDecimal> subtotals = new LinkedHashMap<>();
        attemptItems.forEach(item -> {
            final Merchant merchant = item.getMerchant();
            if (merchant == null) {
                throw new IllegalStateException("WeChat payment item has no merchant");
            }
            merchants.putIfAbsent(merchant.getMerchantId(), merchant);
            subtotals.merge(
                    merchant.getMerchantId(),
                    item.getUnitPrice().multiply(BigDecimal.valueOf(item.getQuantity())),
                    BigDecimal::add
            );
        });

        final Map<Integer, BigDecimal> merchantDiscounts = new LinkedHashMap<>();
        BigDecimal platformDiscount = BigDecimal.ZERO;
        final List<PaymentAttemptCoupon> couponReservations = paymentAttemptCouponRepository
                .findAllByPaymentAttemptOrderByPaymentAttemptCouponId(paymentAttempt);
        for (final PaymentAttemptCoupon reservation : couponReservations) {
            final Coupon coupon = reservation.getCoupon();
            if (CouponService.SCOPE_PLATFORM.equals(coupon.getScope())) {
                platformDiscount = platformDiscount.add(reservation.getDiscountAmount());
            } else if (CouponService.SCOPE_MERCHANT.equals(coupon.getScope()) && coupon.getMerchant() != null) {
                merchantDiscounts.merge(
                        coupon.getMerchant().getMerchantId(), reservation.getDiscountAmount(), BigDecimal::add);
            }
        }

        final Map<Integer, BigDecimal> payableBeforePlatform = new LinkedHashMap<>();
        subtotals.forEach((merchantId, subtotal) -> payableBeforePlatform.put(
                merchantId,
                subtotal.subtract(merchantDiscounts.getOrDefault(merchantId, BigDecimal.ZERO)).max(BigDecimal.ZERO)
        ));
        final BigDecimal totalBeforePlatform = payableBeforePlatform.values().stream()
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        final BigDecimal commissionRate = platformSettingsService.getCommissionRate();
        final BigDecimal platformDiscountToAllocate = money(platformDiscount);
        BigDecimal allocatedPlatformDiscount = BigDecimal.ZERO.setScale(2);
        int index = 0;
        for (final Map.Entry<Integer, BigDecimal> entry : payableBeforePlatform.entrySet()) {
            index++;
            final BigDecimal remainingPlatformDiscount = platformDiscountToAllocate
                    .subtract(allocatedPlatformDiscount)
                    .max(BigDecimal.ZERO);
            final BigDecimal platformAllocation = index == payableBeforePlatform.size()
                    ? remainingPlatformDiscount
                    : proportional(platformDiscountToAllocate, entry.getValue(), totalBeforePlatform)
                            .min(remainingPlatformDiscount)
                            .min(entry.getValue())
                            .max(BigDecimal.ZERO);
            allocatedPlatformDiscount = allocatedPlatformDiscount.add(platformAllocation);
            createPendingRecord(
                    order,
                    merchants.get(entry.getKey()),
                    subtotals.get(entry.getKey()),
                    merchantDiscounts.getOrDefault(entry.getKey(), BigDecimal.ZERO),
                    platformAllocation,
                    commissionRate,
                    providerTransactionsBySubMerchant
            );
        }
    }

    @Transactional(readOnly = true)
    public List<MerchantSettlementDTO> findForMerchant(final String email) {
        final AppUser user = userRepository.findByEmail(email);
        if (user == null) {
            throw new NotFoundException("user not found");
        }
        final Merchant merchant = merchantRepository.findFirstByUser(user);
        if (merchant == null) {
            throw new NotFoundException("merchant not found");
        }
        return merchantOrderGroupRepository.findAllByMerchantOrderByMerchantOrderGroupIdDesc(merchant).stream()
                .map(this::map)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<MerchantSettlementDTO> findAllForAdmin() {
        return merchantOrderGroupRepository.findAllByOrderByMerchantOrderGroupIdDesc().stream()
                .map(this::map)
                .toList();
    }

    @Transactional
    public MerchantSettlementDTO retryManualReviewJob(
            final Integer merchantOrderGroupId,
            final String jobType) {
        final MerchantOrderGroup group = merchantOrderGroupRepository.findById(merchantOrderGroupId)
                .orElseThrow(() -> new NotFoundException("merchant order group not found"));
        final String normalizedJobType = normalizeJobType(jobType);
        if ("profit-sharing".equals(normalizedJobType)) {
            retryProfitSharing(group);
        } else if ("platform-subsidy".equals(normalizedJobType)) {
            retryPlatformSubsidy(group);
        } else {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "unsupported settlement job type");
        }
        return map(group);
    }

    private void createPendingRecord(
            final Order order,
            final Merchant merchant,
            final BigDecimal subtotal,
            final BigDecimal merchantDiscount,
            final BigDecimal platformDiscount,
            final BigDecimal commissionRate,
            final Map<String, String> providerTransactionsBySubMerchant) {
        final String providerTransactionId = providerTransactionsBySubMerchant.get(merchant.getWechatSubMerchantId());
        if (providerTransactionId == null || providerTransactionId.isBlank()) {
            throw new IllegalStateException("WeChat payment has no transaction for merchant");
        }
        final BigDecimal afterMerchantDiscount = subtotal.subtract(merchantDiscount).max(BigDecimal.ZERO);
        final BigDecimal commission = money(afterMerchantDiscount.multiply(commissionRate));
        final MerchantOrderGroup group = new MerchantOrderGroup();
        group.setOrder(order);
        group.setMerchant(merchant);
        group.setProductSubtotal(money(subtotal));
        group.setMerchantDiscount(money(merchantDiscount));
        group.setPlatformDiscountAllocation(money(platformDiscount));
        group.setCustomerPaidAllocation(money(afterMerchantDiscount.subtract(platformDiscount).max(BigDecimal.ZERO)));
        group.setCommissionAmount(commission);
        group.setMerchantReceivable(money(afterMerchantDiscount.subtract(commission).max(BigDecimal.ZERO)));
        group.setStatus(GROUP_PENDING_SHARING);
        group.setCreatedAt(OffsetDateTime.now());
        final MerchantOrderGroup savedGroup = merchantOrderGroupRepository.save(group);

        final ProfitSharingRecord sharingRecord = new ProfitSharingRecord();
        sharingRecord.setMerchantOrderGroup(savedGroup);
        sharingRecord.setAmount(savedGroup.getCommissionAmount());
        sharingRecord.setSharingReference(String.format(
                "OSPS%010dM%010d",
                order.getOrderId(),
                merchant.getMerchantId()
        ));
        sharingRecord.setProviderTransactionId(providerTransactionId);
        sharingRecord.setStatus(SHARING_PENDING);
        sharingRecord.setAttempts(0);
        sharingRecord.setCreatedAt(OffsetDateTime.now());
        sharingRecord.setUpdatedAt(OffsetDateTime.now());
        profitSharingRecordRepository.save(sharingRecord);

        if (savedGroup.getPlatformDiscountAllocation().compareTo(BigDecimal.ZERO) > 0) {
            final PlatformSubsidyRecord subsidyRecord = new PlatformSubsidyRecord();
            subsidyRecord.setMerchantOrderGroup(savedGroup);
            subsidyRecord.setAmount(savedGroup.getPlatformDiscountAllocation());
            subsidyRecord.setSubsidyReference(String.format(
                    "OSSD%010dM%010d",
                    order.getOrderId(),
                    merchant.getMerchantId()
            ));
            subsidyRecord.setProviderTransactionId(providerTransactionId);
            subsidyRecord.setStatus(WechatSubsidyService.STATUS_PENDING);
            subsidyRecord.setAttempts(0);
            subsidyRecord.setCreatedAt(OffsetDateTime.now());
            subsidyRecord.setUpdatedAt(OffsetDateTime.now());
            platformSubsidyRecordRepository.save(subsidyRecord);
        }
    }

    private MerchantSettlementDTO map(final MerchantOrderGroup group) {
        final ProfitSharingRecord sharingRecord = profitSharingRecordRepository
                .findFirstByMerchantOrderGroup(group);
        final PlatformSubsidyRecord subsidyRecord = platformSubsidyRecordRepository
                .findFirstByMerchantOrderGroup(group);
        return new MerchantSettlementDTO(
                group.getMerchantOrderGroupId(),
                group.getOrder().getOrderId(),
                group.getMerchant().getMerchantId(),
                group.getMerchant().getShopName(),
                group.getProductSubtotal(),
                group.getMerchantDiscount(),
                group.getPlatformDiscountAllocation(),
                group.getCustomerPaidAllocation(),
                group.getCommissionAmount(),
                group.getMerchantReceivable(),
                group.getStatus(),
                sharingRecord == null ? null : sharingRecord.getStatus(),
                sharingRecord == null ? null : sharingRecord.getAttempts(),
                sharingRecord == null ? null : sharingRecord.getLastError(),
                subsidyRecord == null ? null : subsidyRecord.getStatus(),
                subsidyRecord == null ? null : subsidyRecord.getAttempts(),
                subsidyRecord == null ? null : subsidyRecord.getLastError(),
                group.getCreatedAt()
        );
    }

    private BigDecimal proportional(
            final BigDecimal amount,
            final BigDecimal merchantAmount,
            final BigDecimal totalAmount) {
        if (totalAmount.compareTo(BigDecimal.ZERO) == 0) {
            return BigDecimal.ZERO.setScale(2);
        }
        return money(amount.multiply(merchantAmount).divide(totalAmount, 8, RoundingMode.HALF_UP));
    }

    private BigDecimal money(final BigDecimal value) {
        return value.setScale(2, RoundingMode.HALF_UP);
    }

    private void retryProfitSharing(final MerchantOrderGroup group) {
        final ProfitSharingRecord sharingRecord = profitSharingRecordRepository.findFirstByMerchantOrderGroup(group);
        if (sharingRecord == null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "profit sharing record is missing");
        }
        if (!isProfitSharingManualReview(sharingRecord, group)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "profit sharing is not in manual review");
        }
        sharingRecord.setStatus(SHARING_PENDING);
        sharingRecord.setAttempts(0);
        sharingRecord.setLastError(null);
        sharingRecord.setUpdatedAt(OffsetDateTime.now());
        group.setStatus(GROUP_PENDING_SHARING);
        merchantOrderGroupRepository.save(group);
        profitSharingRecordRepository.save(sharingRecord);
        paymentAuditService.record(
                "PROFIT_SHARING_RETRY_QUEUED",
                "PROFIT_SHARING",
                sharingRecord.getSharingReference(),
                "Manual review retry queued by administrator"
        );
    }

    private void retryPlatformSubsidy(final MerchantOrderGroup group) {
        final PlatformSubsidyRecord subsidyRecord = platformSubsidyRecordRepository.findFirstByMerchantOrderGroup(group);
        if (subsidyRecord == null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "platform subsidy record is missing");
        }
        if (!WechatSubsidyService.STATUS_MANUAL_REVIEW.equals(subsidyRecord.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "platform subsidy is not in manual review");
        }
        subsidyRecord.setStatus(WechatSubsidyService.STATUS_PENDING);
        subsidyRecord.setAttempts(0);
        subsidyRecord.setLastError(null);
        subsidyRecord.setUpdatedAt(OffsetDateTime.now());
        if (WechatProfitSharingService.GROUP_SHARING_FAILED.equals(group.getStatus())) {
            group.setStatus(GROUP_PENDING_SHARING);
            merchantOrderGroupRepository.save(group);
        }
        platformSubsidyRecordRepository.save(subsidyRecord);
        paymentAuditService.record(
                "PLATFORM_SUBSIDY_RETRY_QUEUED",
                "PLATFORM_SUBSIDY",
                subsidyRecord.getSubsidyReference(),
                "Manual review retry queued by administrator"
        );
    }

    private boolean isProfitSharingManualReview(
            final ProfitSharingRecord sharingRecord,
            final MerchantOrderGroup group) {
        return WechatProfitSharingService.STATUS_MANUAL_REVIEW.equals(sharingRecord.getStatus())
                || WechatProfitSharingService.STATUS_CLOSED.equals(sharingRecord.getStatus())
                || WechatProfitSharingService.GROUP_SHARING_FAILED.equals(group.getStatus());
    }

    private String normalizeJobType(final String jobType) {
        return jobType == null ? "" : jobType.trim().toLowerCase();
    }
}
