import React, { type ReactNode, useCallback, useMemo, useState } from 'react';
import {
  AppstoreOutlined,
  BellOutlined,
  CarOutlined,
  ContainerOutlined,
  DollarOutlined,
  GiftOutlined,
  HomeOutlined,
  LineChartOutlined,
  LogoutOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  ReadOutlined,
  SettingOutlined,
  StarOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { Button, Drawer, Layout, Menu, Modal } from 'antd';
import type { MenuProps } from 'antd';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { clearUser } from '../../redux/reducers/userSlice';
import { logout } from '../../api/auth';
import type { SessionUser, UserRole } from '../../api/session';
import useMerchantProfile from '../../hooks/useMerchantProfile';
import './Layout.css';

const { Header, Sider, Content } = Layout;

type AdminMenuItem = {
  key: string;
  label: ReactNode;
  icon?: ReactNode;
  children?: AdminMenuItem[];
};

type MenuClickEvent = Parameters<NonNullable<MenuProps['onClick']>>[0];

interface AdminLayoutState {
  user: {
    role: UserRole | '';
    user: SessionUser;
  };
}

interface MerchantProfileState {
  shopName?: string | null;
}

const routeKeyMap = [
  { path: '/layout/products', key: '1-1' },
  { path: '/layout/productAdd', key: '1-2' },
  { path: '/layout/categories', key: '1-3' },
  { path: '/layout/inventory-alerts', key: '1-4' },
  { path: '/layout/coupons', key: '3-7' },
  { path: '/layout/settlements', key: '3-9' },
  { path: '/layout/payment-onboarding', key: '3-11' },
  { path: '/layout/settings', key: '3-8' },
  { path: '/layout/payments', key: '3-12' },
  { path: '/layout/refunds', key: '3-10' },
  { path: '/layout/orderList', key: '2-1' },
  { path: '/layout/users', key: '3-1' },
  { path: '/layout/role', key: '3-1' },
  { path: '/layout/productCheck', key: '3-2' },
  { path: '/layout/sales-prediction', key: '3-3' },
  { path: '/layout/merchants', key: '3-4' },
  { path: '/layout/shop', key: '3-5' },
  { path: '/layout/comments', key: '3-6' },
  { path: '/layout/deliveries', key: '4-1' },
  { path: '/layout/delivery-invitations', key: '4-2' },
  { path: '/layout', key: '0-1' },
];

export default function AdminLayout() {
  const { confirm } = Modal;
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const { t } = useTranslation();
  const role = useSelector((state: AdminLayoutState) => state.user.role);
  const user = useSelector((state: AdminLayoutState) => state.user.user);
  const { shopName } = useMerchantProfile() as MerchantProfileState;
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const selectedSideKey = useMemo(() => (
    routeKeyMap.find((item) => location.pathname === item.path)?.key || ''
  ), [location.pathname]);

  const accountChildren: AdminMenuItem[] = role === 'admin' || role === 'deliveryman'
    ? [{ key: 'exit', label: t('manager.rightSubTitle3', 'Sign out'), icon: <LogoutOutlined /> }]
    : [
      { key: 'my', label: t('manager.rightSubTitle1', 'Profile') },
      { key: 'changePassword', label: t('manager.rightSubTitle2', 'Password') },
      { key: 'exit', label: t('manager.rightSubTitle3', 'Sign out'), icon: <LogoutOutlined /> },
    ];

  const topItems: AdminMenuItem[] = [
    ...(role === 'merchant' ? [{
      label: t('manager.rightTitle1', 'Storefront'),
      key: 'home',
      icon: <HomeOutlined />,
    }] : []),
    {
      label: t('notifications.title', 'Notifications'),
      key: 'notifications',
      icon: <BellOutlined />,
    },
    {
      label: t('manager.rightTitle2', 'Account'),
      key: 'mine',
      icon: <UserOutlined />,
      children: accountChildren,
    },
  ];

  const sideItems = useMemo<AdminMenuItem[]>(() => {
    if (role === 'deliveryman') {
      return [
        {
          key: '0',
          icon: <AppstoreOutlined />,
          label: t('manager.overview', 'Overview'),
          children: [
            { key: '0-1', label: t('manager.dashboard', 'Dashboard') },
          ],
        },
        {
          key: '4',
          icon: <CarOutlined />,
          label: t('manager.delivery.title', 'Delivery'),
          children: [
            { key: '4-1', label: t('manager.delivery.myDeliveries', 'My deliveries') },
          ],
        },
      ];
    }

    const productItems: AdminMenuItem[] = [
      { key: '1-1', label: role === 'merchant' ? t('manager.myProducts', 'My products') : t('manager.sideTitle1-1', 'Product list') },
    ];

    if (role === 'merchant') {
      productItems.push({ key: '1-2', label: t('manager.sideTitle1-2', 'Add product') });
      productItems.push({ key: '1-4', label: t('manager.inventoryAlerts.menu', 'Low stock alerts') });
    }

    if (role === 'admin') {
      productItems.push(
        { key: '1-3', label: t('manager.categories', 'Categories') },
        { key: '3-2', label: t('manager.sideTitle3-2', 'Product review') },
        { key: '3-6', label: t('manager.comments', 'Comments'), icon: <StarOutlined /> }
      );
    }

    const orderChildren: AdminMenuItem[] = [
      ...(role === 'admin'
        ? [
          { key: '3-1', label: t('manager.users', 'Users') },
          { key: '3-4', label: t('manager.merchants', 'Merchants') },
        ]
        : []),
      ...(role === 'merchant'
        ? [{ key: '3-5', label: t('manager.shopProfile', 'Shop profile') }]
        : []),
      { key: '2-1', label: role === 'merchant' ? t('manager.storeOrders', 'Store orders') : t('manager.sideTitle2-1', 'Order list') },
    ];

    const operationsChildren: AdminMenuItem[] = [
      { key: '3-3', label: role === 'merchant' ? t('manager.storeRevenue', 'Store revenue') : t('manager.systemRevenue', 'System revenue'), icon: <LineChartOutlined /> },
      ...(role === 'admin'
        ? [
          { key: '3-8', label: t('manager.platformSettings.menu', 'Checkout settings'), icon: <GiftOutlined /> },
          { key: '3-12', label: t('manager.payments.menu', 'Payment attempts'), icon: <DollarOutlined /> },
          { key: '3-10', label: t('manager.refunds.menu', 'Refund work orders'), icon: <DollarOutlined /> },
        ]
        : []),
      ...(role === 'merchant'
        ? [
          { key: '3-7', label: t('manager.merchantCoupons.menu', 'Store coupons'), icon: <GiftOutlined /> },
          { key: '3-11', label: t('manager.paymentOnboarding.menu', 'Payment onboarding'), icon: <DollarOutlined /> },
          { key: '3-9', label: t('manager.settlements.menu', 'Settlement ledger'), icon: <DollarOutlined /> },
        ]
        : []),
    ];

    const items: AdminMenuItem[] = [
      {
        key: '0',
        icon: <AppstoreOutlined />,
        label: t('manager.overview', 'Overview'),
        children: [
          { key: '0-1', label: t('manager.dashboard', 'Dashboard') },
        ],
      },
      {
        key: '1',
        icon: <ReadOutlined />,
        label: t('manager.sideTitle1', 'Products'),
        children: productItems,
      },
      {
        key: '3',
        icon: <ContainerOutlined />,
        label: t('manager.sideTitle2', 'Orders'),
        children: orderChildren,
      },
      {
        key: '2',
        icon: <SettingOutlined />,
        label: t('manager.sideTitle3', 'Operations'),
        children: operationsChildren,
      },
    ];

    if (role === 'admin') {
      items.push({
        key: '4',
        icon: <CarOutlined />,
        label: t('manager.delivery.title', 'Delivery'),
        children: [
          { key: '4-1', label: t('manager.delivery.operations', 'Delivery operations') },
          { key: '4-2', label: t('manager.delivery.invitation.title', 'Invite delivery person') },
        ],
      });
    }

    return items;
  }, [role, t]);

  const handleSignOut = useCallback(() => {
    confirm({
      title: t('manager.exit.title', 'Sign out?'),
      icon: <LogoutOutlined />,
      content: t('manager.exit.content', 'You will return to the login page.'),
      okText: t('manager.exit.okText', 'Sign out'),
      cancelText: t('manager.exit.cancelText', 'Cancel'),
      async onOk() {
        try {
          await logout();
        } finally {
          dispatch(clearUser());
          navigate('/login');
        }
      },
    });
  }, [confirm, dispatch, navigate, t]);

  const onClickMenu = useCallback((event: MenuClickEvent) => {
    setMobileMenuOpen(false);
    switch (String(event.key)) {
      case 'home':
        navigate('/');
        break;
      case 'my':
      case 'changePassword':
        navigate('/userProfile');
        break;
      case 'notifications':
        navigate('/notifications');
        break;
      case '0-1':
        navigate('/layout');
        break;
      case '1-1':
        navigate('/layout/products');
        break;
      case '1-2':
        navigate('/layout/productAdd');
        break;
      case '1-3':
        navigate('/layout/categories');
        break;
      case '1-4':
        navigate('/layout/inventory-alerts');
        break;
      case '2-1':
        navigate('/layout/orderList');
        break;
      case '3-1':
        navigate('/layout/users');
        break;
      case '3-2':
        navigate('/layout/productCheck');
        break;
      case '3-3':
        navigate('/layout/sales-prediction');
        break;
      case '3-4':
        navigate('/layout/merchants');
        break;
      case '3-5':
        navigate('/layout/shop');
        break;
      case '3-6':
        navigate('/layout/comments');
        break;
      case '3-7':
        navigate('/layout/coupons');
        break;
      case '3-8':
        navigate('/layout/settings');
        break;
      case '3-9':
        navigate('/layout/settlements');
        break;
      case '3-10':
        navigate('/layout/refunds');
        break;
      case '3-12':
        navigate('/layout/payments');
        break;
      case '3-11':
        navigate('/layout/payment-onboarding');
        break;
      case '4-1':
        navigate('/layout/deliveries');
        break;
      case '4-2':
        navigate('/layout/delivery-invitations');
        break;
      case 'exit':
        handleSignOut();
        break;
      default:
        break;
    }
  }, [handleSignOut, navigate]);

  const studioName = role === 'merchant'
    ? (shopName || user?.shopName || 'Merchant Studio')
    : role === 'deliveryman' ? 'Delivery Studio' : 'Admin Studio';

  const sideMenu = (
    <Menu
      onClick={onClickMenu}
      mode="inline"
      selectedKeys={selectedSideKey ? [selectedSideKey] : []}
      defaultOpenKeys={['0', '1', '2', '3', '4']}
      items={sideItems}
      className="admin-side-menu"
    />
  );

  const logo = (
    <div className="admin-logo">
      <span className="admin-logo-mark"><AppstoreOutlined /></span>
      {!collapsed && (
        <span>
          {studioName}
        </span>
      )}
    </div>
  );

  return (
    <Layout className="admin-shell">
      <a className="admin-skip-link" href="#admin-main-content">
        {t('common.skipToMain', 'Skip to main content')}
      </a>
      <Sider trigger={null} collapsible collapsed={collapsed} width={268} className="admin-sider admin-desktop-sider">
        {logo}
        {sideMenu}
      </Sider>

      <Drawer
        title={(
          <div className="admin-drawer-logo">
            {studioName}
          </div>
        )}
        placement="left"
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        width={292}
        className="admin-nav-drawer"
      >
        {sideMenu}
      </Drawer>

      <Layout className="admin-main">
        <Header className="admin-header">
          <Button
            type="text"
            className="admin-trigger"
            aria-label="Toggle navigation menu"
            icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
            onClick={() => {
              if (typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches) {
                setMobileMenuOpen(true);
                return;
              }
              setCollapsed((value) => !value);
            }}
          />
          <Menu
            onClick={onClickMenu}
            className="admin-top-menu"
            selectedKeys={[]}
            mode="horizontal"
            items={topItems}
          />
        </Header>
        <Content id="admin-main-content" className="admin-content" role="main" tabIndex={-1}>
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
}
