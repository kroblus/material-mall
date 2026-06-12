import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Button, Card, Col, List, Row, Space, Spin, Statistic, Tag, Typography, message } from 'antd';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { fetchMerchants } from '../../api/merchants';
import { fetchOrders } from '../../api/orders';
import { fetchProducts } from '../../api/products';
import { fetchDeliveryPackages } from '../../api/deliveries';
import { getApiErrorMessage } from '../../api/errors';
import type { ApiId, DeliveryPackage, OrderView } from '../../api/commerce';
import type { Merchant, ProductView } from '../../api/catalog';
import type { SessionUser, UserRole } from '../../api/session';
import AdminSurface from '../../components/ui/AdminSurface';
import { formatCurrency } from '../../shared/lib/formatCurrency';
import useMerchantProfile from '../../hooks/useMerchantProfile';

const { Text } = Typography;

interface ManagementDashboardState {
  user: {
    role: UserRole | '';
    user: SessionUser;
  };
}

interface MerchantProfileState {
  merchantId?: ApiId | null;
  shopStatus?: string | null;
  reviewNote?: string | null;
}

interface DashboardOrderItem {
  orderId?: number;
  orderDate?: string;
  productName?: string;
  shopName?: string;
  status: string;
  amount: number;
  quantity: number;
}

interface AttentionItem {
  label: string;
  action: string;
  actionLabel: string;
}

interface DashboardMetric {
  title: string;
  value: string | number;
}

const isToday = (value?: string | null): boolean => {
  if (!value) return false;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return false;
  const now = new Date();
  return date.getFullYear() === now.getFullYear()
    && date.getMonth() === now.getMonth()
    && date.getDate() === now.getDate();
};

const productStatus = (product: ProductView): string => product.status || product.productStatus || 'Pending';

const sumOrderItems = (
  orders: OrderView[],
  role: UserRole | '',
  merchantId?: ApiId | null,
): DashboardOrderItem[] => orders.flatMap((order) => (
  (order.items || [])
    .filter((item) => role !== 'merchant' || String(item.merchantId) === String(merchantId))
    .map((item) => ({
      orderId: order.id ?? order.orderId,
      orderDate: order.orderDate || order.purchaseDate,
      productName: item.name,
      shopName: item.shopName,
      status: role === 'merchant' ? (item.fulfillmentStatus || order.status || 'Pending') : (order.status || 'Pending'),
      amount: Number(item.price || 0) * Number(item.quantity || 0),
      quantity: Number(item.quantity || 0),
    }))
));

const ManagementDashboard = () => {
  const { role, user } = useSelector((state: ManagementDashboardState) => state.user);
  const navigate = useNavigate();
  const { merchantId, shopStatus, reviewNote } = useMerchantProfile() as MerchantProfileState;
  const [products, setProducts] = useState<ProductView[]>([]);
  const [merchants, setMerchants] = useState<Merchant[]>([]);
  const [orders, setOrders] = useState<OrderView[]>([]);
  const [deliveryPackages, setDeliveryPackages] = useState<DeliveryPackage[]>([]);
  const [loading, setLoading] = useState(false);
  const [dashboardError, setDashboardError] = useState('');

  const loadDashboard = useCallback(async () => {
    if (role === 'merchant' && !merchantId) return;
    setLoading(true);
    setDashboardError('');
    try {
      const productRequest: Promise<ProductView[]> = role === 'deliveryman'
        ? Promise.resolve([])
        : fetchProducts(role === 'merchant' ? { merchantId: merchantId as ApiId } : {});
      const orderRequest: Promise<OrderView[]> = role === 'deliveryman' ? Promise.resolve([]) : fetchOrders();
      const merchantRequest: Promise<Merchant[]> = role === 'admin' ? fetchMerchants() : Promise.resolve([]);
      const deliveryRequest: Promise<DeliveryPackage[]> = role === 'admin' || role === 'deliveryman'
        ? fetchDeliveryPackages(role === 'deliveryman' && user?.deliveryPersonId ? { deliveryPersonId: user.deliveryPersonId } : {})
        : Promise.resolve([]);
      const [productItems, orderItems, merchantItems, deliveryItems] = await Promise.all([
        productRequest,
        orderRequest,
        merchantRequest,
        deliveryRequest,
      ]);
      setProducts(productItems || []);
      setOrders(orderItems || []);
      setMerchants(merchantItems || []);
      setDeliveryPackages(deliveryItems || []);
    } catch (error) {
      const errorMessage = getApiErrorMessage(error, 'Dashboard data could not be loaded');
      setDashboardError(errorMessage);
      message.error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [merchantId, role, user?.deliveryPersonId]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const scopedOrderItems = useMemo(() => sumOrderItems(orders, role, merchantId), [merchantId, orders, role]);
  const todayItems = useMemo(() => scopedOrderItems.filter((item) => isToday(item.orderDate)), [scopedOrderItems]);
  const openItems = useMemo(() => scopedOrderItems.filter((item) => !['Delivered', 'Cancelled'].includes(item.status)), [scopedOrderItems]);

  const stats = useMemo(() => ({
    pendingProducts: products.filter((product) => productStatus(product) === 'Pending').length,
    rejectedProducts: products.filter((product) => productStatus(product) === 'Rejected').length,
    pendingMerchants: merchants.filter((merchant) => (merchant.shopStatus || 'Pending') === 'Pending').length,
    todayOrders: new Set(todayItems.map((item) => item.orderId)).size,
    openOrders: new Set(openItems.map((item) => item.orderId)).size,
    unitsToday: todayItems.reduce((sum, item) => sum + item.quantity, 0),
    openDeliveries: deliveryPackages.filter((item) => !['Delivered', 'Cancelled'].includes(item.status || 'Pending')).length,
    unassignedDeliveries: deliveryPackages.filter((item) => !item.deliveryPersonId).length,
  }), [deliveryPackages, merchants, openItems, products, todayItems]);

  const alertItems = useMemo(() => {
    const items: AttentionItem[] = [];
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
    if ((role === 'admin' || role === 'deliveryman') && stats.openDeliveries > 0) {
      items.push({ label: `${stats.openDeliveries} delivery packages are still active`, action: '/layout/deliveries', actionLabel: 'Open deliveries' });
    }
    if (role === 'admin' && stats.unassignedDeliveries > 0) {
      items.push({ label: `${stats.unassignedDeliveries} delivery packages need assignment`, action: '/layout/deliveries', actionLabel: 'Assign packages' });
    }
    return items;
  }, [role, shopStatus, stats]);

  const recentOrders = useMemo(() => (
    [...scopedOrderItems]
      .sort((a, b) => new Date(b.orderDate || 0).getTime() - new Date(a.orderDate || 0).getTime())
      .slice(0, 6)
  ), [scopedOrderItems]);

  const dashboardMetrics = useMemo<DashboardMetric[]>(() => (
    role === 'deliveryman'
      ? [
        { title: 'Assigned packages', value: deliveryPackages.length },
        { title: 'Active deliveries', value: stats.openDeliveries },
        { title: 'Delivered packages', value: deliveryPackages.filter((item) => item.status === 'Delivered').length },
        { title: 'Unassigned packages', value: stats.unassignedDeliveries },
      ]
      : role === 'admin'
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
  ), [deliveryPackages, role, shopStatus, stats]);

  return (
    <AdminSurface
      eyebrow="Overview"
      title={role === 'merchant' ? 'Store dashboard' : role === 'deliveryman' ? 'Delivery dashboard' : 'Admin dashboard'}
      subtitle={role === 'merchant'
        ? 'A compact view of shop approval, product review, and order load.'
        : role === 'deliveryman'
          ? 'A compact view of assigned package load and delivery attention.'
        : 'A compact view of review queues, order load, and operational attention.'}
      actions={null}
    >
      {loading && <Spin style={{ marginBottom: 16 }} />}

      {dashboardError && (
        <Alert
          type="error"
          showIcon
          style={{ marginBottom: 16 }}
          message={dashboardError}
        />
      )}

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
