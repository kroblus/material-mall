import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Button, Card, Col, List, Row, Space, Spin, Statistic, Tag, Typography, message } from 'antd';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { fetchMerchants } from '../../api/merchants';
import { fetchOrders } from '../../api/orders';
import { fetchProducts } from '../../api/products';
import AdminSurface from '../../components/ui/AdminSurface';
import { formatCurrency } from '../../utils/formatCurrency';
import useMerchantProfile from '../../hooks/useMerchantProfile';

const { Text } = Typography;

const isToday = (value) => {
  if (!value) return false;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return false;
  const now = new Date();
  return date.getFullYear() === now.getFullYear()
    && date.getMonth() === now.getMonth()
    && date.getDate() === now.getDate();
};

const sumOrderItems = (orders, role, merchantId) => (orders || []).flatMap((order) => (
  (order.items || [])
    .filter((item) => role !== 'merchant' || String(item.merchantId) === String(merchantId))
    .map((item) => ({
      orderId: order.id,
      orderDate: order.orderDate,
      productName: item.name,
      shopName: item.shopName,
      status: role === 'merchant' ? (item.fulfillmentStatus || order.status || 'Pending') : (order.status || 'Pending'),
      amount: Number(item.price || 0) * Number(item.quantity || 0),
      quantity: Number(item.quantity || 0),
    }))
));

const ManagementDashboard = () => {
  const { role } = useSelector((state) => state.user);
  const navigate = useNavigate();
  const { merchantId, shopStatus, reviewNote } = useMerchantProfile();
  const [products, setProducts] = useState([]);
  const [merchants, setMerchants] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);

  const loadDashboard = useCallback(async () => {
    if (role === 'merchant' && !merchantId) return;
    setLoading(true);
    try {
      const [productItems, orderItems, merchantItems] = await Promise.all([
        fetchProducts(role === 'merchant' ? { merchantId } : {}),
        fetchOrders(),
        role === 'admin' ? fetchMerchants() : Promise.resolve([]),
      ]);
      setProducts(productItems || []);
      setOrders(orderItems || []);
      setMerchants(merchantItems || []);
    } catch (error) {
      message.error(error.response?.data?.message || 'Dashboard data could not be loaded');
    } finally {
      setLoading(false);
    }
  }, [merchantId, role]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const scopedOrderItems = useMemo(() => sumOrderItems(orders, role, merchantId), [merchantId, orders, role]);
  const todayItems = useMemo(() => scopedOrderItems.filter((item) => isToday(item.orderDate)), [scopedOrderItems]);
  const openItems = useMemo(() => scopedOrderItems.filter((item) => !['Delivered', 'Cancelled'].includes(item.status)), [scopedOrderItems]);

  const stats = useMemo(() => ({
    pendingProducts: products.filter((product) => product.status === 'Pending').length,
    rejectedProducts: products.filter((product) => product.status === 'Rejected').length,
    pendingMerchants: merchants.filter((merchant) => (merchant.shopStatus || 'Pending') === 'Pending').length,
    todayOrders: new Set(todayItems.map((item) => item.orderId)).size,
    openOrders: new Set(openItems.map((item) => item.orderId)).size,
    unitsToday: todayItems.reduce((sum, item) => sum + item.quantity, 0),
  }), [merchants, openItems, products, todayItems]);

  const alertItems = useMemo(() => {
    const items = [];
    if (role === 'admin' && stats.pendingProducts > 0) {
      items.push({ label: `${stats.pendingProducts} products are waiting for review`, action: '/layout/productCheck', actionLabel: 'Review products' });
    }
    if (role === 'admin' && stats.pendingMerchants > 0) {
      items.push({ label: `${stats.pendingMerchants} merchants are waiting for review`, action: '/layout/merchants', actionLabel: 'Review merchants' });
    }
    if (role === 'merchant' && shopStatus !== 'Approved') {
      items.push({ label: `Shop status is ${shopStatus || 'Pending'}`, action: '/layout/shop', actionLabel: 'Update shop' });
    }
    if (role === 'merchant' && stats.rejectedProducts > 0) {
      items.push({ label: `${stats.rejectedProducts} products need revision`, action: '/layout/products', actionLabel: 'View products' });
    }
    if (stats.openOrders > 0) {
      items.push({ label: `${stats.openOrders} orders still need attention`, action: '/layout/orderList', actionLabel: 'Open orders' });
    }
    return items;
  }, [role, shopStatus, stats]);

  const recentOrders = useMemo(() => (
    [...scopedOrderItems]
      .sort((a, b) => new Date(b.orderDate || 0) - new Date(a.orderDate || 0))
      .slice(0, 6)
  ), [scopedOrderItems]);

  const dashboardMetrics = useMemo(() => (
    role === 'admin'
      ? [
        { title: 'Pending products', value: stats.pendingProducts },
        { title: 'Pending merchants', value: stats.pendingMerchants },
        { title: 'Open orders', value: stats.openOrders },
        { title: 'Today orders', value: stats.todayOrders },
      ]
      : [
        { title: 'Shop status', value: shopStatus || 'Pending' },
        { title: 'Products in review', value: stats.pendingProducts },
        { title: 'Rejected products', value: stats.rejectedProducts },
        { title: 'Units today', value: stats.unitsToday },
      ]
  ), [role, shopStatus, stats]);

  return (
    <AdminSurface
      eyebrow="Overview"
      title={role === 'merchant' ? 'Store dashboard' : 'Admin dashboard'}
      subtitle={role === 'merchant'
        ? 'A compact view of shop approval, product review, and order load.'
        : 'A compact view of review queues, order load, and operational attention.'}
    >
      {loading && <Spin style={{ marginBottom: 16 }} />}

      {role === 'merchant' && shopStatus !== 'Approved' && (
        <Alert
          type={shopStatus === 'Rejected' ? 'error' : 'warning'}
          showIcon
          style={{ marginBottom: 16 }}
          message={(
            <Space wrap>
              <span>Shop approval</span>
              <Tag color={shopStatus === 'Rejected' ? 'red' : 'gold'}>{shopStatus || 'Pending'}</Tag>
            </Space>
          )}
          description={reviewNote || 'Your shop must be approved before new product publishing is available.'}
        />
      )}

      <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
        {dashboardMetrics.map((metric) => (
          <Col xs={24} sm={12} xl={6} key={metric.title}>
            <Card bordered={false}>
              <Statistic title={metric.title} value={metric.value} />
            </Card>
          </Col>
        ))}
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={10}>
          <Card title="Attention" bordered={false}>
            {alertItems.length > 0 ? (
              <List
                dataSource={alertItems}
                renderItem={(item) => (
                  <List.Item
                    actions={[
                      <Button type="link" onClick={() => navigate(item.action)} key={item.action}>
                        {item.actionLabel}
                      </Button>,
                    ]}
                  >
                    <Text>{item.label}</Text>
                  </List.Item>
                )}
              />
            ) : (
              <Text type="secondary">No urgent operational alerts.</Text>
            )}
          </Card>
        </Col>
        <Col xs={24} lg={14}>
          <Card title="Recent order activity" bordered={false}>
            {recentOrders.length > 0 ? (
              <List
                dataSource={recentOrders}
                renderItem={(item) => (
                  <List.Item>
                    <Space direction="vertical" size={0}>
                      <Text strong>{item.productName}</Text>
                      <Text type="secondary">
                        {[item.shopName, formatCurrency(item.amount), item.status].filter(Boolean).join(' | ')}
                      </Text>
                    </Space>
                  </List.Item>
                )}
              />
            ) : (
              <Text type="secondary">No order activity yet.</Text>
            )}
          </Card>
        </Col>
      </Row>
    </AdminSurface>
  );
};

export default ManagementDashboard;
