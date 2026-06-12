import { index, layout, route, type RouteConfig } from '@react-router/dev/routes';

export default [
  layout('./routes/app-shell.tsx', [
    layout('./routes/guards/storefront.tsx', [
      index('./App.tsx'),
      route('userProfile', './pages/UserProfile.tsx'),
      route('product/:id', './pages/Product.tsx'),
      route('merchant/:merchantId', './pages/MerchantStore.tsx'),
      route('login', './pages/Login.tsx'),
      route('signUp', './pages/SignUp.tsx'),
      route('cart', './pages/cart/Cart.tsx'),
      route('order', './pages/Order.tsx'),
      route('checkout', './pages/checkout/Checkout.tsx'),
    ]),
    route('forgot-password', './pages/auth/ForgotPassword.tsx'),
    route('reset-password', './pages/auth/ResetPassword.tsx'),
    route('verify-email', './pages/auth/VerifyEmail.tsx'),
    route('delivery-invitation', './pages/auth/DeliveryInvitation.tsx'),
    layout('./routes/guards/user.tsx', [
      route('dashboard', './components/Dashboard.tsx'),
      route('payments/wechat/:paymentReference', './pages/payments/WechatPaymentStatus.tsx'),
    ]),
    layout('./routes/guards/authenticated.tsx', [
      route('notifications', './pages/Notifications.tsx'),
    ]),
    layout('./routes/guards/management.tsx', [
      route('layout', './admin/layout/AdminLayout.tsx', [
        index('./admin/dashboard/ManagementDashboard.tsx'),
        route('products', './admin/products/ProductManagement.tsx'),
        layout('./routes/guards/admin.tsx', [
          route('role', './routes/legacy/user-management-role.tsx'),
          route('users', './admin/users/UserManagement.tsx'),
          route('merchants', './admin/merchants/MerchantManagement.tsx'),
          route('categories', './admin/categories/CategoryManagement.tsx'),
          route('settings', './admin/settings/PlatformSettings.tsx'),
          route('payments', './admin/payments/AdminPayments.tsx'),
          route('refunds', './admin/refunds/AdminRefunds.tsx'),
          route('delivery-invitations', './admin/deliveries/DeliveryInvitations.tsx'),
          route('productCheck', './admin/roles/ProductReview.tsx'),
          route('comments', './admin/reviews/CommentManagement.tsx'),
        ]),
        layout('./routes/guards/merchant.tsx', [
          route('shop', './admin/merchants/MerchantProfile.tsx'),
          route('productAdd', './admin/products/ProductCreate.tsx'),
          route('inventory-alerts', './admin/products/InventoryAlerts.tsx'),
          route('coupons', './admin/coupons/MerchantCoupons.tsx'),
          route('payment-onboarding', './admin/payments/MerchantPaymentOnboarding.tsx'),
          route('settlements', './admin/settlements/MerchantSettlements.tsx'),
        ]),
        layout('./routes/guards/admin-or-merchant.tsx', [
          route('orderList', './admin/orders/OrderManagement.tsx'),
        ]),
        layout('./routes/guards/admin-or-deliveryman.tsx', [
          route('deliveries', './admin/deliveries/DeliveryManagement.tsx'),
        ]),
        route('sales-prediction', './admin/roles/SalesPredictionChart.tsx'),
      ]),
    ]),
  ]),
] satisfies RouteConfig;
