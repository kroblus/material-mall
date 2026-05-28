import React, { useMemo, useState } from 'react';
import {
  AppstoreOutlined,
  ContainerOutlined,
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
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { clearUser } from '../../redux/reducers/userSlice';
import useMerchantProfile from '../../hooks/useMerchantProfile';
import './Layout.css';

const { Header, Sider, Content } = Layout;

const routeKeyMap = [
  { path: '/layout/products', key: '1-1' },
  { path: '/layout/productAdd', key: '1-2' },
  { path: '/layout/categories', key: '1-3' },
  { path: '/layout/orderList', key: '2-1' },
  { path: '/layout/users', key: '3-1' },
  { path: '/layout/role', key: '3-1' },
  { path: '/layout/productCheck', key: '3-2' },
  { path: '/layout/sales-prediction', key: '3-3' },
  { path: '/layout/merchants', key: '3-4' },
  { path: '/layout/shop', key: '3-5' },
  { path: '/layout/comments', key: '3-6' },
  { path: '/layout', key: '0-1' },
];

export default function AdminLayout() {
  const { confirm } = Modal;
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const { t } = useTranslation();
  const role = useSelector((state) => state.user.role);
  const user = useSelector((state) => state.user.user);
  const { shopName } = useMerchantProfile();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const selectedSideKey = useMemo(() => (
    routeKeyMap.find((item) => location.pathname === item.path)?.key || ''
  ), [location.pathname]);

  const accountChildren = role === 'admin'
    ? [{ key: 'exit', label: t('manager.rightSubTitle3', 'Sign out'), icon: <LogoutOutlined /> }]
    : [
      { key: 'my', label: t('manager.rightSubTitle1', 'Profile') },
      { key: 'changePassword', label: t('manager.rightSubTitle2', 'Password') },
      { key: 'exit', label: t('manager.rightSubTitle3', 'Sign out'), icon: <LogoutOutlined /> },
    ];

  const topItems = [
    ...(role === 'admin' ? [] : [{
      label: t('manager.rightTitle1', 'Storefront'),
      key: 'home',
      icon: <HomeOutlined />,
    }]),
    {
      label: t('manager.rightTitle2', 'Account'),
      key: 'mine',
      icon: <UserOutlined />,
      children: accountChildren,
    },
  ];

  const sideItems = useMemo(() => {
    const productItems = [
      { key: '1-1', label: role === 'merchant' ? t('manager.myProducts', 'My products') : t('manager.sideTitle1-1', 'Product list') },
    ];

    if (role === 'merchant') {
      productItems.push({ key: '1-2', label: t('manager.sideTitle1-2', 'Add product') });
    }

    if (role === 'admin') {
      productItems.push(
        { key: '1-3', label: t('manager.categories', 'Categories') },
        { key: '3-2', label: t('manager.sideTitle3-2', 'Product review') },
        { key: '3-6', label: t('manager.comments', 'Comments'), icon: <StarOutlined /> }
      );
    }

    const items = [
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
        children: [
          { key: '2-1', label: role === 'merchant' ? t('manager.storeOrders', 'Store orders') : t('manager.sideTitle2-1', 'Order list') },
        ],
      },
      {
        key: '2',
        icon: <SettingOutlined />,
        label: t('manager.sideTitle3', 'Operations'),
        children: [
          { key: '3-3', label: role === 'merchant' ? t('manager.storeRevenue', 'Store revenue') : t('manager.systemRevenue', 'System revenue'), icon: <LineChartOutlined /> },
        ],
      },
    ];

    if (role === 'admin') {
      items[2].children.unshift(
        { key: '3-1', label: t('manager.users', 'Users') },
        { key: '3-4', label: t('manager.merchants', 'Merchants') }
      );
    }

    if (role === 'merchant') {
      items[2].children.unshift({ key: '3-5', label: t('manager.shopProfile', 'Shop profile') });
    }

    return items;
  }, [role, t]);

  const handleSignOut = () => {
    confirm({
      title: t('manager.exit.title', 'Sign out?'),
      icon: <LogoutOutlined />,
      content: t('manager.exit.content', 'You will return to the login page.'),
      okText: t('manager.exit.okText', 'Sign out'),
      cancelText: t('manager.exit.cancelText', 'Cancel'),
      onOk() {
        localStorage.removeItem('email');
        localStorage.removeItem('password');
        localStorage.removeItem('userToken');
        dispatch(clearUser());
        navigate('/login');
      },
    });
  };

  const onClickMenu = (event) => {
    setMobileMenuOpen(false);
    switch (event.key) {
      case 'home':
        navigate('/');
        break;
      case 'my':
      case 'changePassword':
        navigate('/userProfile');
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
      case 'exit':
        handleSignOut();
        break;
      default:
        break;
    }
  };

  const sideMenu = (
    <Menu
      onClick={onClickMenu}
      mode="inline"
      selectedKeys={selectedSideKey ? [selectedSideKey] : []}
      defaultOpenKeys={['0', '1', '2', '3']}
      items={sideItems}
      className="admin-side-menu"
    />
  );

  const logo = (
    <div className="admin-logo">
      <span className="admin-logo-mark"><AppstoreOutlined /></span>
      {!collapsed && <span>{role === 'merchant' ? (shopName || user?.shopName || 'Merchant Studio') : 'Admin Studio'}</span>}
    </div>
  );

  return (
    <Layout className="admin-shell">
      <Sider trigger={null} collapsible collapsed={collapsed} width={268} className="admin-sider admin-desktop-sider">
        {logo}
        {sideMenu}
      </Sider>

      <Drawer
        title={<div className="admin-drawer-logo">{role === 'merchant' ? (shopName || user?.shopName || 'Merchant Studio') : 'Admin Studio'}</div>}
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
              if (window.matchMedia('(max-width: 767px)').matches) {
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
        <Content className="admin-content">
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
}
