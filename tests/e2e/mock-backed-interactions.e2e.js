import { expect, test } from 'playwright/test';

const futureExpiry = () => new Date(Date.now() + 15 * 60 * 1000).toISOString();

const authPayload = (role = 'user') => ({
  message: 'Session active',
  role,
  user: {
    userId: role === 'deliveryman' ? 5 : 3,
    firstName: role === 'deliveryman' ? 'Drew' : 'Leo',
    lastName: role === 'deliveryman' ? 'Driver' : 'Buyer',
    email: role === 'deliveryman' ? 'driver@example.com' : 'buyer@example.com',
  },
  deliveryPersonId: role === 'deliveryman' ? 1 : null,
});

const mockSession = async (page, role = 'user', language = 'en') => {
  await page.addInitScript((nextLanguage) => window.localStorage.setItem('i18nextLng', nextLanguage), language);
  await page.route('**/api/auth/me', (route) => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify(authPayload(role)),
  }));
  await page.route('**/api/me/cart', (route) => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({ items: [] }),
  }));
};

const mockDeliveryQueue = async (page) => {
  await page.route('**/api/delivery-people/user/5', (route) => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({
      deliveryPersonId: 1,
      user: 5,
      trackingEnabled: false,
      trackingMode: 'Gps',
    }),
  }));
  await page.route('**/api/delivery-packages?*', (route) => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify([
      {
        deliveryPackageId: 31,
        orderId: 91,
        status: 'ReadyForPickup',
        shopName: 'Stone Atelier',
        shippingAddress: '19 Garden Street',
        items: [],
        events: [],
      },
      {
        deliveryPackageId: 32,
        orderId: 92,
        status: 'PickedUp',
        shopName: 'Marble House',
        shippingAddress: '8 River Road',
        items: [],
        events: [],
      },
    ]),
  }));
  await page.route('**/api/delivery-packages/*/tracking', (route) => route.fulfill({
    status: 503,
    contentType: 'application/json',
    body: JSON.stringify({ message: 'Tracking temporarily unavailable.' }),
  }));
};

const mockNotifications = async (page, initialNotifications = []) => {
  let notifications = initialNotifications;
  await page.route('**/api/auth/csrf', (route) => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({
      token: 'test-csrf-token',
      headerName: 'X-XSRF-TOKEN',
      parameterName: '_csrf',
    }),
  }));
  await page.route('**/api/me/notifications', (route) => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify(notifications),
  }));
  await page.route('**/api/me/notifications/*/read', async (route) => {
    const notificationId = Number(route.request().url().match(/notifications\/(\d+)\/read$/)?.[1]);
    notifications = notifications.map((notification) => (
      notification.notificationId === notificationId
        ? { ...notification, readAt: new Date().toISOString() }
        : notification
    ));
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(notifications.find((notification) => notification.notificationId === notificationId)),
    });
  });
  await page.route('**/api/me/notifications/*/archive', async (route) => {
    const notificationId = Number(route.request().url().match(/notifications\/(\d+)\/archive$/)?.[1]);
    const archived = notifications.find((notification) => notification.notificationId === notificationId);
    notifications = notifications.filter((notification) => notification.notificationId !== notificationId);
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ ...archived, archivedAt: new Date().toISOString() }),
    });
  });
};

const mockPaymentBackOffice = async (page) => {
  const paymentAuditEvents = [
    {
      auditEventId: 3001,
      eventType: 'WECHAT_PAYMENT_NOTIFICATION_ACCEPTED',
      entityType: 'PAYMENT_ATTEMPT',
      entityReference: 'PAY0000000501',
      details: 'Verified WeChat Pay notification accepted for asynchronous processing',
      createdAt: new Date(Date.now() - 13 * 60 * 1000).toISOString(),
    },
    {
      auditEventId: 3002,
      eventType: 'PAYMENT_REMOTE_MAINTENANCE_FAILED',
      entityType: 'PAYMENT_ATTEMPT',
      entityReference: 'PAY0000000501',
      details: 'IllegalStateException: provider query timeout',
      createdAt: new Date(Date.now() - 11 * 60 * 1000).toISOString(),
    },
    {
      auditEventId: 3003,
      eventType: 'PAYMENT_ATTEMPT_PAID',
      entityType: 'PAYMENT_ATTEMPT',
      entityReference: 'PAY0000000501',
      details: 'Verified payment notification completed',
      createdAt: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
    },
  ];
  const payments = [
    {
      paymentReference: 'PAY0000000501',
      provider: 'WECHAT',
      channel: 'NATIVE',
      status: 'PAID',
      amount: 88,
      providerTransactionId: 'wx-provider-501',
      orderId: 501,
      userId: 3,
      userEmail: 'buyer@example.com',
      createdAt: new Date(Date.now() - 16 * 60 * 1000).toISOString(),
      expiresAt: new Date(Date.now() - 1 * 60 * 1000).toISOString(),
      paidAt: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
      latestAuditEventType: 'PAYMENT_REMOTE_MAINTENANCE_FAILED',
      latestAuditDetails: 'IllegalStateException: provider query timeout',
      latestAuditAt: new Date(Date.now() - 11 * 60 * 1000).toISOString(),
    },
    {
      paymentReference: 'PAY0000000502',
      provider: 'WECHAT',
      channel: 'H5',
      status: 'PENDING',
      amount: 45,
      providerTransactionId: null,
      orderId: null,
      userId: 4,
      userEmail: 'mobile-buyer@example.com',
      createdAt: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
      expiresAt: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
      paidAt: null,
      latestAuditEventType: null,
      latestAuditDetails: null,
      latestAuditAt: null,
    },
  ];
  let settlements = [
    {
      merchantOrderGroupId: 41,
      orderId: 501,
      merchantId: 7,
      shopName: 'Stone Atelier',
      productSubtotal: 100,
      merchantDiscount: 0,
      platformDiscountAllocation: 12,
      customerPaidAllocation: 88,
      commissionAmount: 10,
      merchantReceivable: 90,
      status: 'REFUND_REQUESTED',
      profitSharingStatus: 'SHARING_FAILED',
      profitSharingAttempts: 5,
      profitSharingLastError: 'retry limit reached: receiver rejected',
      platformSubsidyStatus: 'MANUAL_REVIEW',
      platformSubsidyAttempts: 5,
      platformSubsidyLastError: 'retry limit reached: provider subsidy timeout',
      createdAt: new Date().toISOString(),
    },
    {
      merchantOrderGroupId: 42,
      orderId: 502,
      merchantId: 7,
      shopName: 'Stone Atelier',
      productSubtotal: 50,
      merchantDiscount: 5,
      platformDiscountAllocation: 0,
      customerPaidAllocation: 45,
      commissionAmount: 4.5,
      merchantReceivable: 40.5,
      status: 'SHARED',
      profitSharingStatus: 'FINISHED',
      profitSharingAttempts: 1,
      profitSharingLastError: null,
      platformSubsidyStatus: null,
      platformSubsidyAttempts: null,
      platformSubsidyLastError: null,
      createdAt: new Date().toISOString(),
    },
  ];
  let refunds = [
    {
      merchantRefundRecordId: 91,
      refundReference: 'OSRF0000000501M0000000007',
      merchantOrderGroupId: 41,
      orderId: 501,
      merchantId: 7,
      merchantName: 'Stone Atelier',
      amount: 88,
      reason: 'Customer return approved',
      status: 'PENDING_SUBSIDY_RETURN',
      providerStatus: 'SUCCESS',
      attempts: 3,
      lastError: '',
      createdAt: new Date().toISOString(),
    },
    {
      merchantRefundRecordId: 92,
      refundReference: 'OSRF0000000503M0000000007',
      merchantOrderGroupId: 43,
      orderId: 503,
      merchantId: 7,
      merchantName: 'Stone Atelier',
      amount: 20,
      reason: 'Provider failure',
      status: 'MANUAL_REVIEW',
      providerStatus: 'FAILED',
      attempts: 8,
      lastError: 'provider subsidy result: FAILED',
      createdAt: new Date().toISOString(),
    },
  ];
  const settlementAudits = new Map([
    [41, [
      paymentAuditEvents[0],
      {
        auditEventId: 1004,
        eventType: 'PAYMENT_ATTEMPT_PAID',
        entityType: 'PAYMENT_ATTEMPT',
        entityReference: 'PAY0000000501',
        details: 'Verified payment notification completed',
        createdAt: new Date(Date.now() - 12 * 60 * 1000).toISOString(),
      },
      {
        auditEventId: 1002,
        eventType: 'PROFIT_SHARING_MANUAL_REVIEW',
        entityType: 'PROFIT_SHARING',
        entityReference: 'OSPS0000000501M0000000007',
        details: 'retry limit reached: receiver rejected',
        createdAt: new Date(Date.now() - 9 * 60 * 1000).toISOString(),
      },
      {
        auditEventId: 1003,
        eventType: 'PLATFORM_SUBSIDY_MANUAL_REVIEW',
        entityType: 'PLATFORM_SUBSIDY',
        entityReference: 'OSSD0000000501M0000000007',
        details: 'retry limit reached: provider subsidy timeout',
        createdAt: new Date(Date.now() - 7 * 60 * 1000).toISOString(),
      },
    ]],
  ]);
  const refundAudits = new Map([
    [92, [
      {
        auditEventId: 2001,
        eventType: 'MERCHANT_GROUP_REFUND_MANUAL_REVIEW',
        entityType: 'MERCHANT_REFUND',
        entityReference: 'OSRF0000000503M0000000007',
        details: 'provider subsidy result: FAILED',
        createdAt: new Date(Date.now() - 4 * 60 * 1000).toISOString(),
      },
    ]],
  ]);

  await page.route('**/api/admin/settlements', (route) => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify(settlements),
  }));
  await page.route('**/api/admin/refunds', (route) => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify(refunds),
  }));
  await page.route('**/api/admin/refunds/maintenance/reconcile', (route) => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({
      subsidyRecordsScanned: 3,
      profitSharingRecordsScanned: 2,
      refundRecordsScanned: 1,
      runAt: new Date().toISOString(),
    }),
  }));
  await page.route('**/api/admin/payments/maintenance/reconcile', (route) => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({
      notificationsProcessed: 1,
      paymentsReconciled: 2,
      runAt: new Date().toISOString(),
    }),
  }));
  await page.route('**/api/admin/payments', (route) => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify(payments),
  }));
  await page.route('**/api/admin/payment-audits/payments/*', (route) => {
    const paymentReference = decodeURIComponent(new URL(route.request().url()).pathname.split('/')[5]);
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(paymentReference === 'PAY0000000501' ? paymentAuditEvents : []),
    });
  });
  await page.route('**/api/admin/payment-audits/settlements/*', (route) => {
    const merchantOrderGroupId = Number(new URL(route.request().url()).pathname.split('/')[5]);
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(settlementAudits.get(merchantOrderGroupId) || []),
    });
  });
  await page.route('**/api/admin/payment-audits/refunds/*', (route) => {
    const merchantRefundRecordId = Number(new URL(route.request().url()).pathname.split('/')[5]);
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(refundAudits.get(merchantRefundRecordId) || []),
    });
  });
  await page.route('**/api/admin/settlements/*/jobs/*/retry', (route) => {
    const parts = new URL(route.request().url()).pathname.split('/');
    const merchantOrderGroupId = Number(parts[4]);
    const jobType = parts[6];
    let updatedSettlement = settlements.find(
      (settlement) => settlement.merchantOrderGroupId === merchantOrderGroupId,
    );
    settlements = settlements.map((settlement) => {
      if (settlement.merchantOrderGroupId !== merchantOrderGroupId) {
        return settlement;
      }
      updatedSettlement = {
        ...settlement,
        ...(jobType === 'platform-subsidy'
          ? {
            platformSubsidyStatus: 'PENDING',
            platformSubsidyAttempts: 0,
            platformSubsidyLastError: null,
          }
          : {
            status: 'PENDING_SHARING',
            profitSharingStatus: 'PENDING',
            profitSharingAttempts: 0,
            profitSharingLastError: null,
          }),
      };
      return updatedSettlement;
    });
    const events = settlementAudits.get(merchantOrderGroupId) || [];
    events.unshift({
      auditEventId: 1100 + events.length,
      eventType: jobType === 'platform-subsidy' ? 'PLATFORM_SUBSIDY_RETRY_QUEUED' : 'PROFIT_SHARING_RETRY_QUEUED',
      entityType: jobType === 'platform-subsidy' ? 'PLATFORM_SUBSIDY' : 'PROFIT_SHARING',
      entityReference: jobType === 'platform-subsidy'
        ? 'OSSD0000000501M0000000007'
        : 'OSPS0000000501M0000000007',
      details: 'Manual review retry queued by administrator',
      createdAt: new Date().toISOString(),
    });
    settlementAudits.set(merchantOrderGroupId, events);
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(updatedSettlement),
    });
  });
  await page.route('**/api/admin/refunds/*/retry', (route) => {
    const parts = new URL(route.request().url()).pathname.split('/');
    const merchantRefundRecordId = Number(parts[4]);
    let updatedRefund = refunds.find((refund) => refund.merchantRefundRecordId === merchantRefundRecordId);
    refunds = refunds.map((refund) => {
      if (refund.merchantRefundRecordId !== merchantRefundRecordId) {
        return refund;
      }
      updatedRefund = {
        ...refund,
        status: 'PENDING_REFUND',
        attempts: 0,
        lastError: null,
      };
      return updatedRefund;
    });
    const events = refundAudits.get(merchantRefundRecordId) || [];
    events.unshift({
      auditEventId: 2100 + events.length,
      eventType: 'MERCHANT_GROUP_REFUND_RETRY_QUEUED',
      entityType: 'MERCHANT_REFUND',
      entityReference: updatedRefund?.refundReference || 'OSRF0000000503M0000000007',
      details: 'Manual review retry queued by administrator',
      createdAt: new Date().toISOString(),
    });
    refundAudits.set(merchantRefundRecordId, events);
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(updatedRefund),
    });
  });
  await page.route('**/api/merchant/settlements', (route) => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify(settlements),
  }));
  await page.route('**/api/merchants/user/3', (route) => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({
      merchantId: 7,
      shopName: 'Stone Atelier',
      shopStatus: 'Approved',
      paymentOnboardingStatus: 'PENDING',
      wechatSubMerchantId: null,
    }),
  }));
  await page.route('**/api/merchant/payment-onboarding', (route) => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({
      merchantId: 7,
      shopName: 'Stone Atelier',
      shopStatus: 'Approved',
      paymentOnboardingStatus: 'PENDING',
      wechatSubMerchantId: null,
    }),
  }));
};

const mockMerchantPromotionOperations = async (page) => {
  await page.route('**/api/merchants/user/3', (route) => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({
      merchantId: 7,
      shopName: 'Stone Atelier',
      shopStatus: 'Approved',
      paymentOnboardingStatus: 'COMPLETED',
      wechatSubMerchantId: 'sub-merchant-7',
    }),
  }));
  await page.route('**/api/merchant/coupons', (route) => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify([
      {
        couponId: 301,
        scope: 'MERCHANT',
        name: 'Winter store coupon',
        discountType: 'FIXED',
        discountValue: 12,
        minimumSpend: 60,
        validFrom: null,
        validUntil: null,
        totalUsageLimit: 100,
        usedCount: 8,
        perUserUsageLimit: 1,
        enabled: true,
        merchantId: 7,
      },
      {
        couponId: 302,
        scope: 'MERCHANT',
        name: 'VIP percent coupon',
        discountType: 'PERCENTAGE',
        discountValue: 0.15,
        minimumSpend: 80,
        validFrom: null,
        validUntil: null,
        totalUsageLimit: null,
        usedCount: 2,
        perUserUsageLimit: 2,
        enabled: false,
        merchantId: 7,
      },
    ]),
  }));
  await page.route('**/api/merchant/inventory-alerts', (route) => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify([
      {
        productId: 91,
        productName: 'Basalt tile',
        stockQuantity: 3,
        lowStockThreshold: 10,
        productStatus: 'Approved',
      },
    ]),
  }));
};

const mockAdminCheckoutSettings = async (page) => {
  await page.route('**/api/admin/settings/commission-rate', (route) => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({ commissionRate: 0.1 }),
  }));
  await page.route('**/api/admin/platform-coupons', (route) => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify([
      {
        couponId: 401,
        scope: 'PLATFORM',
        name: 'Platform welcome coupon',
        discountType: 'PERCENTAGE',
        discountValue: 0.1,
        minimumSpend: 100,
        validFrom: null,
        validUntil: null,
        totalUsageLimit: 500,
        usedCount: 12,
        perUserUsageLimit: 1,
        enabled: true,
      },
    ]),
  }));
};

const mockMerchantOrderPrivacy = async (page) => {
  await page.route('**/api/merchants/user/3', (route) => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({
      merchantId: 7,
      shopName: 'Stone Atelier',
      shopStatus: 'Approved',
      paymentOnboardingStatus: 'COMPLETED',
      wechatSubMerchantId: 'sub-merchant-7',
    }),
  }));
  await page.route('**/api/orders', (route) => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify([
      {
        id: 701,
        orderDate: new Date().toISOString(),
        totalAmount: 80,
        status: 'Processing',
        userId: 42,
        userName: 'Hidden Buyer',
        billingAddress: 'Hidden Buyer Lane',
        paymentMethod: 'WECHAT',
        paymentSummary: 'WeChat Pay',
        items: [
          {
            orderDetailId: 901,
            productId: 101,
            name: 'Private buyer granite',
            quantity: 2,
            price: 40,
            merchantId: 7,
            shopName: 'Stone Atelier',
            fulfillmentStatus: 'Processing',
          },
        ],
        deliveries: [],
      },
    ]),
  }));
};

test.describe('mock-backed production interactions', () => {
  test('renders native QR and H5 payment branches', async ({ page }) => {
    await mockSession(page);
    await mockNotifications(page);

    let nativeStatus = 'PENDING';
    await page.route('**/api/me/payments/native-reference', (route) => route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        paymentReference: 'native-reference',
        amount: 128.5,
        channel: 'NATIVE',
        status: nativeStatus,
        checkoutUrl: 'weixin://wxpay/bizpayurl?pr=native-reference',
        expiresAt: futureExpiry(),
      }),
    }));
    await page.route('**/api/me/payments/native-reference/cancel', (route) => {
      nativeStatus = 'CANCELLED';
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          paymentReference: 'native-reference',
          amount: 128.5,
          channel: 'NATIVE',
          status: nativeStatus,
          checkoutUrl: 'weixin://wxpay/bizpayurl?pr=native-reference',
          expiresAt: futureExpiry(),
        }),
      });
    });

    await page.goto('/payments/wechat/native-reference');
    await expect(page.getByRole('heading', { name: 'WeChat payment status', level: 1 })).toBeVisible();
    await expect(page.getByText('Waiting for payment')).toBeVisible();
    await expect(page.getByRole('img', { name: 'WeChat payment QR code' })).toBeVisible();
    await page.getByRole('button', { name: 'Cancel payment' }).click();
    await expect(page.getByText('Payment cancelled')).toBeVisible();

    await page.route('**/api/me/payments/h5-reference', (route) => route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        paymentReference: 'h5-reference',
        amount: 66,
        channel: 'H5',
        status: 'PENDING',
        checkoutUrl: 'https://pay.example.com/wechat/h5-reference',
        expiresAt: futureExpiry(),
      }),
    }));

    await page.goto('/payments/wechat/h5-reference');
    await expect(page.getByRole('button', { name: 'Continue to WeChat Pay' })).toBeVisible();
    await expect(page.getByText('Open the WeChat payment page in your mobile browser.')).toBeVisible();
  });

  test('marks notifications read and archives them', async ({ page }) => {
    await mockSession(page);
    await mockNotifications(page, [{
      notificationId: 11,
      type: 'ORDER_STATUS',
      title: 'Order packed',
      message: 'Your order is ready for dispatch.',
      createdAt: new Date().toISOString(),
      readAt: null,
    }]);

    await page.goto('/notifications');
    await expect(page.getByText('1 unread notifications')).toBeVisible();
    await page.getByRole('button', { name: 'Mark as read' }).click();
    await expect(page.getByText('0 unread notifications')).toBeVisible();
    await expect(page.getByText('Unread', { exact: true })).toHaveCount(0);

    await page.getByRole('button', { name: 'Archive' }).click();
    await expect(page.getByText('No notifications yet.')).toBeVisible();
  });

  test('shows notification mutation errors', async ({ page }) => {
    await mockSession(page);
    await mockNotifications(page, [{
      notificationId: 12,
      type: 'LOW_STOCK',
      title: 'Low stock',
      message: 'One product needs attention.',
      createdAt: new Date().toISOString(),
      readAt: null,
    }]);
    await page.route('**/api/me/notifications/12/read', (route) => route.fulfill({
      status: 503,
      contentType: 'application/json',
      body: JSON.stringify({ message: 'Notification service is unavailable.' }),
    }));

    await page.goto('/notifications');
    await page.getByRole('button', { name: 'Mark as read' }).click();
    await expect(page.getByText('Notification service is unavailable.')).toBeVisible();
  });

  test('surfaces order API failures instead of falling back to an empty order list', async ({ page }) => {
    await mockSession(page);
    await mockNotifications(page);
    await page.route('**/api/me/orders', (route) => route.fulfill({
      status: 503,
      contentType: 'application/json',
      body: JSON.stringify({ message: 'Order service is down.' }),
    }));

    await page.goto('/order');
    await expect(page.getByRole('heading', { name: 'My Order', level: 1 })).toBeVisible();
    await expect(page.getByText('Order service is down.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Retry' })).toBeVisible();
    await expect(page.getByText('No orders yet')).toHaveCount(0);
  });

  test('renders admin payment and refund statuses consistently', async ({ page }) => {
    await mockSession(page, 'admin');
    await mockNotifications(page);
    await mockPaymentBackOffice(page);

    await page.goto('/layout/refunds');
    await expect(page.getByRole('heading', { name: 'Merchant-group refunds', level: 1 })).toBeVisible();
    await page.getByRole('button', { name: 'Run payout jobs' }).click();
    await expect(page.getByText('Payout maintenance run completed')).toBeVisible();
    await expect(page.getByText('Subsidy records scanned: 3. Profit-sharing records scanned: 2. Refund records scanned: 1.')).toBeVisible();
    const settlementPanel = page.getByLabel('Merchant settlements');
    await expect(settlementPanel.getByText('Refund requested')).toBeVisible();
    await expect(settlementPanel.getByText('Sharing failed')).toBeVisible();
    await expect(settlementPanel.getByText('Subsidy status')).toBeVisible();
    await expect(settlementPanel.getByText('Sharing: 5 attempts')).toBeVisible();
    await expect(settlementPanel.getByText('Subsidy: 5 attempts')).toBeVisible();
    await expect(settlementPanel.getByText('retry limit reached: provider subsidy timeout')).toBeVisible();
    await expect(settlementPanel.getByRole('button', { name: 'Retry sharing' })).toBeVisible();
    await expect(settlementPanel.getByRole('button', { name: 'Retry subsidy' })).toBeVisible();
    await expect(settlementPanel.getByText('Finished')).toBeVisible();
    await settlementPanel.getByRole('button', { name: 'View audit' }).first().click();
    await expect(page.getByRole('dialog').getByText('WeChat notification accepted')).toBeVisible();
    await expect(page.getByRole('dialog').getByText('Platform subsidy sent to manual review')).toBeVisible();
    await expect(page.getByRole('dialog').getByText('PLATFORM_SUBSIDY · OSSD0000000501M0000000007')).toBeVisible();
    await page.getByRole('button', { name: 'Close' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await settlementPanel.getByRole('button', { name: 'Retry subsidy' }).click();
    await expect(settlementPanel.getByText('Pending subsidy')).toBeVisible();
    await expect(settlementPanel.getByText('Subsidy: 0 attempts')).toBeVisible();

    await page.getByRole('tab', { name: 'Refund work orders' }).click();
    const workOrderPanel = page.getByLabel('Refund work orders');
    await expect(workOrderPanel.getByText('Returning subsidy')).toBeVisible();
    await expect(workOrderPanel.getByText('Manual review')).toBeVisible();
    await expect(workOrderPanel.getByText('Refund: 3 attempts')).toBeVisible();
    await expect(workOrderPanel.getByText('Refund: 8 attempts')).toBeVisible();
    await expect(workOrderPanel.getByText('Success')).toBeVisible();
    await expect(workOrderPanel.getByText('Failed', { exact: true })).toBeVisible();
    await expect(workOrderPanel.getByText('provider subsidy result: FAILED')).toBeVisible();
    await expect(workOrderPanel.getByRole('button', { name: 'Retry refund' })).toBeVisible();
    await workOrderPanel.getByRole('button', { name: 'Retry refund' }).click();
    await expect(workOrderPanel.getByText('Pending refund')).toBeVisible();
    await expect(workOrderPanel.getByText('Refund: 0 attempts')).toBeVisible();
    await workOrderPanel.getByRole('button', { name: 'View audit' }).nth(1).click();
    await expect(page.getByRole('dialog').getByText('Merchant-group refund retry queued')).toBeVisible();
    await expect(page.getByRole('dialog').getByText('Manual review retry queued by administrator')).toBeVisible();
  });

  test('renders admin payment attempts and reconciliation audit issues', async ({ page }) => {
    await mockSession(page, 'admin');
    await mockNotifications(page);
    await mockPaymentBackOffice(page);

    await page.goto('/layout/payments');
    await expect(page.getByRole('heading', { name: 'Payment attempts', level: 1 })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Skip to main content' }))
      .toHaveAttribute('href', '#admin-main-content');
    await expect(page.getByRole('main')).toHaveAttribute('id', 'admin-main-content');
    await expect(page.getByText('Recent payment operations')).toBeVisible();
    await expect(page.getByText('PAY0000000501')).toBeVisible();
    await expect(page.getByRole('cell', { name: 'buyer@example.com', exact: true })).toBeVisible();
    await expect(page.getByText('Payment reconciliation failed')).toBeVisible();
    await expect(page.getByText('IllegalStateException: provider query timeout')).toBeVisible();
    await expect(page.getByRole('cell', { name: 'mobile-buyer@example.com', exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Run maintenance' }).click();
    await expect(page.getByText('Maintenance run completed')).toBeVisible();
    await expect(page.getByText('Inbox callbacks processed: 1. Pending payments reconciled: 2.')).toBeVisible();

    await page.getByRole('button', { name: 'View audit' }).first().click();
    await expect(page.getByRole('dialog').getByText('WeChat notification accepted')).toBeVisible();
    await expect(page.getByRole('dialog').getByText('Payment completed')).toBeVisible();
    await expect(page.getByRole('dialog').getByText('PAYMENT_ATTEMPT · PAY0000000501')).toHaveCount(3);
  });

  test('renders merchant settlement statuses and manual review totals consistently', async ({ page }) => {
    await mockSession(page, 'merchant');
    await mockNotifications(page);
    await mockPaymentBackOffice(page);

    await page.goto('/layout/settlements');
    await expect(page.getByRole('heading', { name: 'Settlement ledger', level: 1 })).toBeVisible();
    await expect(page.getByText('Needs review')).toBeVisible();
    await expect(page.getByText('Settlement status')).toBeVisible();
    await expect(page.getByText('Subsidy status')).toBeVisible();
    await expect(page.getByText('Sharing: 5 attempts')).toBeVisible();
    await expect(page.getByText('Subsidy: 5 attempts')).toBeVisible();
    await expect(page.getByText('retry limit reached: receiver rejected')).toBeVisible();
    await expect(page.getByText('Refund requested')).toBeVisible();
    await expect(page.getByText('Sharing failed')).toBeVisible();
    await expect(page.getByText('Shared')).toBeVisible();
    await expect(page.getByText('Finished')).toBeVisible();
  });

  test('renders merchant payment onboarding checkout gate', async ({ page }) => {
    await mockSession(page, 'merchant');
    await mockNotifications(page);
    await mockPaymentBackOffice(page);

    await page.goto('/layout/payment-onboarding');
    await expect(page.getByRole('heading', { name: 'WeChat Pay onboarding', level: 1 })).toBeVisible();
    await expect(page.getByText('Checkout is disabled')).toBeVisible();
    await expect(page.getByText('Pending review')).toBeVisible();
    await expect(page.getByText('No sub-merchant ID')).toBeVisible();
    await expect(page.getByText('Products can stay visible')).toBeVisible();
  });

  test('merchant store orders hide buyer identity and user search controls', async ({ page }) => {
    await mockSession(page, 'merchant');
    await mockNotifications(page);
    await mockMerchantOrderPrivacy(page);

    await page.goto('/layout/orderList');
    await expect(page.getByRole('heading', { name: 'Store orders', level: 1 })).toBeVisible();
    await expect(page.getByRole('textbox', { name: 'Search orders by user name' })).toHaveCount(0);
    await expect(page.getByRole('columnheader', { name: 'User Name' })).toHaveCount(0);
    await expect(page.getByText('Private buyer granite')).toBeVisible();
    await expect(page.getByText('Hidden Buyer')).toHaveCount(0);
    await expect(page.getByText('Hidden Buyer Lane')).toHaveCount(0);
  });

  test('renders merchant coupons and low-stock alerts with consistent labels', async ({ page }) => {
    await mockSession(page, 'merchant');
    await mockNotifications(page);
    await mockMerchantPromotionOperations(page);

    await page.goto('/layout/coupons');
    await expect(page.getByRole('heading', { name: 'Store coupons', level: 1 })).toBeVisible();
    await expect(page.getByText('Winter store coupon')).toBeVisible();
    await expect(page.getByText('VIP percent coupon')).toBeVisible();
    await expect(page.getByText('Per-user limit')).toBeVisible();
    await expect(page.getByText('Active')).toBeVisible();
    await expect(page.getByText('Paused')).toBeVisible();

    await page.goto('/layout/inventory-alerts');
    await expect(page.getByRole('heading', { name: 'Low stock alerts', level: 1 })).toBeVisible();
    await expect(page.getByText('Basalt tile')).toBeVisible();
    await expect(page.getByRole('columnheader', { name: 'Available' })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: 'Alert threshold' })).toBeVisible();
    await expect(page.getByText('Approved')).toBeVisible();
  });

  test('renders admin checkout settings and platform coupons consistently', async ({ page }) => {
    await mockSession(page, 'admin');
    await mockNotifications(page);
    await mockAdminCheckoutSettings(page);

    await page.goto('/layout/settings');
    await expect(page.getByRole('heading', { name: 'Checkout settings', level: 1 })).toBeVisible();
    await expect(page.getByText('Commission rate', { exact: true })).toBeVisible();
    await expect(page.getByText('Platform coupons')).toBeVisible();
    await expect(page.getByText('Platform welcome coupon')).toBeVisible();
    await expect(page.getByText('Per-user limit')).toBeVisible();
    await expect(page.getByText('Active')).toBeVisible();
  });

  test('delivery queue supports keyboard selection and surfaces tracking poll failures', async ({ page }) => {
    await mockSession(page, 'deliveryman');
    await mockNotifications(page);
    await mockDeliveryQueue(page);

    await page.goto('/layout/deliveries');
    await expect(page.getByRole('heading', { name: 'My deliveries', level: 1 })).toBeVisible();
    await expect(page.getByText('Live location could not be refreshed.')).toBeVisible();

    const secondTask = page.getByRole('button', { name: /Package #32/ });
    await secondTask.focus();
    await expect(secondTask).toBeFocused();
    await secondTask.press('Enter');
    await expect(page.getByRole('heading', { name: 'Package #32', level: 3 })).toBeVisible();
  });

  test('renders the delivery queue in Chinese without corrupted locale text', async ({ page }) => {
    await mockSession(page, 'deliveryman', 'zh');
    await mockNotifications(page);
    await mockDeliveryQueue(page);

    await page.goto('/layout/deliveries');
    await expect(page.getByRole('heading', { name: '我的配送任务', level: 1 })).toBeVisible();
    await expect(page.getByText('无法刷新实时位置。')).toBeVisible();
    await expect(page.getByLabel('配送位置地图')).toBeVisible();
    await expect(page.getByRole('button', { name: /包裹 #32/ })).toBeVisible();
  });
});
