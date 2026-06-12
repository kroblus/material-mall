package ru.kroblus.my_mall.service.settlement;

import ru.kroblus.my_mall.service.payout.WechatProfitSharingService;
import ru.kroblus.my_mall.service.payout.WechatSubsidyService;
import ru.kroblus.my_mall.service.payment.PaymentAuditService;
import ru.kroblus.my_mall.service.payment.WechatSubOrderTransaction;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import ru.kroblus.my_mall.entity.Coupon;
import ru.kroblus.my_mall.entity.Merchant;
import ru.kroblus.my_mall.entity.MerchantOrderGroup;
import ru.kroblus.my_mall.entity.Order;
import ru.kroblus.my_mall.entity.PaymentAttempt;
import ru.kroblus.my_mall.entity.PaymentAttemptCoupon;
import ru.kroblus.my_mall.entity.PaymentAttemptItem;
import ru.kroblus.my_mall.entity.PlatformSubsidyRecord;
import ru.kroblus.my_mall.entity.ProfitSharingRecord;
import ru.kroblus.my_mall.repository.MerchantOrderGroupRepository;
import ru.kroblus.my_mall.repository.MerchantRepository;
import ru.kroblus.my_mall.repository.PaymentAttemptCouponRepository;
import ru.kroblus.my_mall.repository.PlatformSubsidyRecordRepository;
import ru.kroblus.my_mall.repository.ProfitSharingRecordRepository;
import ru.kroblus.my_mall.repository.UserRepository;
import ru.kroblus.my_mall.service.commerce.CouponService;
import ru.kroblus.my_mall.service.admin.PlatformSettingsService;

@ExtendWith(MockitoExtension.class)
class MerchantSettlementServiceTest {

    @Mock private MerchantOrderGroupRepository merchantOrderGroupRepository;
    @Mock private ProfitSharingRecordRepository profitSharingRecordRepository;
    @Mock private PlatformSubsidyRecordRepository platformSubsidyRecordRepository;
    @Mock private PaymentAttemptCouponRepository paymentAttemptCouponRepository;
    @Mock private PlatformSettingsService platformSettingsService;
    @Mock private PaymentAuditService paymentAuditService;
    @Mock private UserRepository userRepository;
    @Mock private MerchantRepository merchantRepository;

    @InjectMocks private MerchantSettlementService merchantSettlementService;

    @Test
    void missingMerchantSubTransactionRejectsSettlementCreation() {
        final Merchant merchant = merchant(1);
        final PaymentAttempt paymentAttempt = new PaymentAttempt();
        final Order order = new Order();
        order.setOrderId(9);
        when(paymentAttemptCouponRepository.findAllByPaymentAttemptOrderByPaymentAttemptCouponId(paymentAttempt))
                .thenReturn(List.of());
        when(platformSettingsService.getCommissionRate()).thenReturn(new BigDecimal("0.10"));

        assertThatThrownBy(() -> merchantSettlementService.createPendingRecords(
                paymentAttempt,
                order,
                List.of(item(merchant, "100.00")),
                List.of()
        )).isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("WeChat payment has no transaction for merchant");

        org.mockito.Mockito.verify(merchantOrderGroupRepository, never()).save(any(MerchantOrderGroup.class));
        org.mockito.Mockito.verify(profitSharingRecordRepository, never())
                .save(any(ru.kroblus.my_mall.entity.ProfitSharingRecord.class));
        org.mockito.Mockito.verify(platformSubsidyRecordRepository, never()).save(any(PlatformSubsidyRecord.class));
    }

    @Test
    void platformCouponIsAllocatedByMerchantPaidAmountBeforePlatformDiscount() {
        final Merchant firstMerchant = merchant(1);
        final Merchant secondMerchant = merchant(2);
        final PaymentAttempt paymentAttempt = new PaymentAttempt();
        final Order order = new Order();
        order.setOrderId(9);
        when(platformSettingsService.getCommissionRate()).thenReturn(new BigDecimal("0.10"));
        when(paymentAttemptCouponRepository.findAllByPaymentAttemptOrderByPaymentAttemptCouponId(paymentAttempt))
                .thenReturn(List.of(
                        reservation(merchantCoupon(firstMerchant), "20.00"),
                        reservation(platformCoupon(), "18.00")
                ));
        when(merchantOrderGroupRepository.save(any(MerchantOrderGroup.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        merchantSettlementService.createPendingRecords(
                paymentAttempt,
                order,
                List.of(item(firstMerchant, "100.00"), item(secondMerchant, "100.00")),
                List.of(
                        new WechatSubOrderTransaction("sub-merchant-1", "transaction-1"),
                        new WechatSubOrderTransaction("sub-merchant-2", "transaction-2")
                )
        );

        final ArgumentCaptor<MerchantOrderGroup> captor = ArgumentCaptor.forClass(MerchantOrderGroup.class);
        org.mockito.Mockito.verify(merchantOrderGroupRepository, org.mockito.Mockito.times(2)).save(captor.capture());
        assertThat(captor.getAllValues()).satisfiesExactly(
                first -> {
                    assertThat(first.getMerchantDiscount()).isEqualByComparingTo("20.00");
                    assertThat(first.getPlatformDiscountAllocation()).isEqualByComparingTo("8.00");
                    assertThat(first.getCustomerPaidAllocation()).isEqualByComparingTo("72.00");
                    assertThat(first.getCommissionAmount()).isEqualByComparingTo("8.00");
                    assertThat(first.getMerchantReceivable()).isEqualByComparingTo("72.00");
                },
                second -> {
                    assertThat(second.getMerchantDiscount()).isEqualByComparingTo("0.00");
                    assertThat(second.getPlatformDiscountAllocation()).isEqualByComparingTo("10.00");
                    assertThat(second.getCustomerPaidAllocation()).isEqualByComparingTo("90.00");
                    assertThat(second.getCommissionAmount()).isEqualByComparingTo("10.00");
                    assertThat(second.getMerchantReceivable()).isEqualByComparingTo("90.00");
                }
        );
        final ArgumentCaptor<PlatformSubsidyRecord> subsidyCaptor =
                ArgumentCaptor.forClass(PlatformSubsidyRecord.class);
        org.mockito.Mockito.verify(platformSubsidyRecordRepository, org.mockito.Mockito.times(2))
                .save(subsidyCaptor.capture());
        assertThat(subsidyCaptor.getAllValues()).satisfiesExactly(
                first -> {
                    assertThat(first.getAmount()).isEqualByComparingTo("8.00");
                    assertThat(first.getProviderTransactionId()).isEqualTo("transaction-1");
                },
                second -> {
                    assertThat(second.getAmount()).isEqualByComparingTo("10.00");
                    assertThat(second.getProviderTransactionId()).isEqualTo("transaction-2");
                }
        );
    }

    @Test
    void adminRetryQueuesManualReviewProfitSharingForAnotherAttempt() {
        final MerchantOrderGroup group = group();
        group.setStatus(WechatProfitSharingService.GROUP_SHARING_FAILED);
        final ProfitSharingRecord sharingRecord = profitSharingRecord(group);
        sharingRecord.setStatus(WechatProfitSharingService.STATUS_MANUAL_REVIEW);
        sharingRecord.setAttempts(5);
        sharingRecord.setLastError("receiver rejected");
        when(merchantOrderGroupRepository.findById(3)).thenReturn(Optional.of(group));
        when(profitSharingRecordRepository.findFirstByMerchantOrderGroup(group)).thenReturn(sharingRecord);

        assertThat(merchantSettlementService.retryManualReviewJob(3, "profit-sharing").getProfitSharingStatus())
                .isEqualTo(MerchantSettlementService.SHARING_PENDING);

        verify(merchantOrderGroupRepository).save(group);
        verify(profitSharingRecordRepository).save(sharingRecord);
        verify(paymentAuditService).record(
                "PROFIT_SHARING_RETRY_QUEUED",
                "PROFIT_SHARING",
                "sharing-reference",
                "Manual review retry queued by administrator"
        );
        assertThat(group.getStatus()).isEqualTo(MerchantSettlementService.GROUP_PENDING_SHARING);
        assertThat(sharingRecord.getStatus()).isEqualTo(MerchantSettlementService.SHARING_PENDING);
        assertThat(sharingRecord.getAttempts()).isZero();
        assertThat(sharingRecord.getLastError()).isNull();
    }

    @Test
    void adminRetryQueuesManualReviewPlatformSubsidyForAnotherAttempt() {
        final MerchantOrderGroup group = group();
        final PlatformSubsidyRecord subsidyRecord = subsidyRecord(group);
        subsidyRecord.setStatus(WechatSubsidyService.STATUS_MANUAL_REVIEW);
        subsidyRecord.setAttempts(5);
        subsidyRecord.setLastError("provider timeout");
        when(merchantOrderGroupRepository.findById(3)).thenReturn(Optional.of(group));
        when(platformSubsidyRecordRepository.findFirstByMerchantOrderGroup(group)).thenReturn(subsidyRecord);

        assertThat(merchantSettlementService.retryManualReviewJob(3, "platform-subsidy").getPlatformSubsidyStatus())
                .isEqualTo(WechatSubsidyService.STATUS_PENDING);

        verify(platformSubsidyRecordRepository).save(subsidyRecord);
        verify(paymentAuditService).record(
                "PLATFORM_SUBSIDY_RETRY_QUEUED",
                "PLATFORM_SUBSIDY",
                "subsidy-reference",
                "Manual review retry queued by administrator"
        );
        assertThat(subsidyRecord.getStatus()).isEqualTo(WechatSubsidyService.STATUS_PENDING);
        assertThat(subsidyRecord.getAttempts()).isZero();
        assertThat(subsidyRecord.getLastError()).isNull();
    }

    private Merchant merchant(final Integer id) {
        final Merchant merchant = new Merchant();
        merchant.setMerchantId(id);
        merchant.setWechatSubMerchantId("sub-merchant-" + id);
        return merchant;
    }

    private PaymentAttemptItem item(final Merchant merchant, final String amount) {
        final PaymentAttemptItem item = new PaymentAttemptItem();
        item.setMerchant(merchant);
        item.setUnitPrice(new BigDecimal(amount));
        item.setQuantity(1);
        return item;
    }

    private PaymentAttemptCoupon reservation(final Coupon coupon, final String discount) {
        final PaymentAttemptCoupon reservation = new PaymentAttemptCoupon();
        reservation.setCoupon(coupon);
        reservation.setDiscountAmount(new BigDecimal(discount));
        return reservation;
    }

    private Coupon merchantCoupon(final Merchant merchant) {
        final Coupon coupon = new Coupon();
        coupon.setScope(CouponService.SCOPE_MERCHANT);
        coupon.setMerchant(merchant);
        return coupon;
    }

    private Coupon platformCoupon() {
        final Coupon coupon = new Coupon();
        coupon.setScope(CouponService.SCOPE_PLATFORM);
        return coupon;
    }

    private MerchantOrderGroup group() {
        final Merchant merchant = merchant(7);
        merchant.setShopName("Merchant");
        final Order order = new Order();
        order.setOrderId(11);
        final MerchantOrderGroup group = new MerchantOrderGroup();
        group.setMerchantOrderGroupId(3);
        group.setMerchant(merchant);
        group.setOrder(order);
        group.setProductSubtotal(new BigDecimal("100.00"));
        group.setMerchantDiscount(BigDecimal.ZERO);
        group.setPlatformDiscountAllocation(new BigDecimal("12.00"));
        group.setCustomerPaidAllocation(new BigDecimal("88.00"));
        group.setCommissionAmount(new BigDecimal("10.00"));
        group.setMerchantReceivable(new BigDecimal("90.00"));
        group.setStatus(MerchantSettlementService.GROUP_PENDING_SHARING);
        group.setCreatedAt(OffsetDateTime.now());
        return group;
    }

    private ProfitSharingRecord profitSharingRecord(final MerchantOrderGroup group) {
        final ProfitSharingRecord record = new ProfitSharingRecord();
        record.setMerchantOrderGroup(group);
        record.setSharingReference("sharing-reference");
        record.setProviderTransactionId("provider-transaction");
        record.setAmount(new BigDecimal("10.00"));
        record.setStatus(WechatProfitSharingService.STATUS_MANUAL_REVIEW);
        record.setAttempts(0);
        record.setCreatedAt(OffsetDateTime.now());
        record.setUpdatedAt(OffsetDateTime.now());
        return record;
    }

    private PlatformSubsidyRecord subsidyRecord(final MerchantOrderGroup group) {
        final PlatformSubsidyRecord record = new PlatformSubsidyRecord();
        record.setMerchantOrderGroup(group);
        record.setSubsidyReference("subsidy-reference");
        record.setProviderTransactionId("provider-transaction");
        record.setAmount(new BigDecimal("12.00"));
        record.setStatus(WechatSubsidyService.STATUS_MANUAL_REVIEW);
        record.setAttempts(0);
        record.setCreatedAt(OffsetDateTime.now());
        record.setUpdatedAt(OffsetDateTime.now());
        return record;
    }
}
