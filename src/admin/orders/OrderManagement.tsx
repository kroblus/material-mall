import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Button, DatePicker, Empty, Input, Modal, Select, Space, Table, Tag, message } from 'antd';
import type { TableProps } from 'antd';
import type { Dayjs } from 'dayjs';
import { useTranslation } from 'react-i18next';
import { useSelector } from 'react-redux';
import { fetchOrders, updateOrderItemStatus, updateOrderStatus } from '../../api/orders';
import type { ApiId, OrderStatus, OrderView } from '../../api/commerce';
import { getApiErrorMessage } from '../../api/errors';
import type { SessionUser, UserRole } from '../../api/session';
import AdminSurface from '../../components/ui/AdminSurface';
import { formatCurrency } from '../../shared/lib/formatCurrency';
import useMerchantProfile from '../../hooks/useMerchantProfile';

const statusColors: Record<string, string> = {
  Pending: 'blue',
  Processing: 'cyan',
  Shipped: 'orange',
  Delivered: 'green',
  Cancelled: 'red',
};

const statusOptions: Array<{ label: OrderStatus; value: OrderStatus }> = [
  { label: 'Pending', value: 'Pending' },
  { label: 'Processing', value: 'Processing' },
  { label: 'Shipped', value: 'Shipped' },
  { label: 'Delivered', value: 'Delivered' },
  { label: 'Cancelled', value: 'Cancelled' },
];

interface OrderManagementState {
  user: {
    role: UserRole | '';
    user: SessionUser;
  };
}

interface MerchantProfileState {
  merchantId?: ApiId | null;
}

interface OrderRow {
  key: string;
  orderId?: ApiId;
  orderDetailId?: ApiId;
  orderData?: string;
  userName: string;
  shopName?: string;
  productName: string;
  quantity: number;
  productPrice: number;
  orderStatus: OrderStatus;
  itemStatus: OrderStatus;
}

interface OrderFilters {
  userName: string;
  dateRange: [Dayjs | null, Dayjs | null] | null;
  status?: OrderStatus;
}

interface StatusChangeRequest {
  record: OrderRow;
  status: OrderStatus;
  currentStatus: OrderStatus;
}

type OrderColumns = NonNullable<TableProps<OrderRow>['columns']>;

const emptyFilters: OrderFilters = {
  userName: '',
  dateRange: null,
  status: undefined,
};

const formatDateTime = (value: string | undefined, language: string): string => {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return new Intl.DateTimeFormat(language || undefined, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
};

const orderId = (order: OrderView): ApiId | undefined => order.id ?? order.orderId;

const orderStatus = (order: OrderView): OrderStatus => order.status || order.orderStatus || 'Pending';

const orderDate = (order: OrderView): string | undefined => order.orderDate || order.purchaseDate;

const orderRows = (
  items: OrderView[],
  role: UserRole | '',
  merchantId?: ApiId | null,
): OrderRow[] => items.flatMap((order) => (
  (order.items || [])
    .filter((item) => role !== 'merchant' || String(item.merchantId) === String(merchantId))
    .map((item) => {
      const currentOrderId = orderId(order);
      const currentOrderStatus = orderStatus(order);
      const detailKey = item.orderDetailId ?? item.productId ?? item.name ?? 'item';
      return {
        key: `${currentOrderId ?? 'order'}-${detailKey}`,
        orderId: currentOrderId,
        orderDetailId: item.orderDetailId,
        orderData: orderDate(order),
        userName: order.userName || '',
        shopName: item.shopName,
        productName: item.name || 'Unnamed product',
        quantity: Number(item.quantity ?? item.qty ?? 0),
        productPrice: Number(item.price || 0),
        orderStatus: currentOrderStatus,
        itemStatus: item.fulfillmentStatus || currentOrderStatus || 'Pending',
      };
    })
));

const filterRows = (rows: OrderRow[], filters: OrderFilters, role: UserRole | ''): OrderRow[] => {
  const keyword = filters.userName.trim().toLowerCase();
  return rows.filter((order) => {
    if (role !== 'merchant' && keyword && !order.userName.toLowerCase().includes(keyword)) return false;

    if (filters.dateRange?.[0] && filters.dateRange?.[1]) {
      const from = filters.dateRange[0].startOf('day').valueOf();
      const to = filters.dateRange[1].endOf('day').valueOf();
      const orderTime = new Date(order.orderData || 0).getTime();
      if (!Number.isFinite(orderTime) || orderTime < from || orderTime > to) return false;
    }

    if (filters.status) {
      return role === 'merchant'
        ? order.itemStatus === filters.status
        : order.orderStatus === filters.status;
    }

    return true;
  });
};

const OrderList = () => {
  const { role } = useSelector((state: OrderManagementState) => state.user);
  const { merchantId } = useMerchantProfile() as MerchantProfileState;
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [draftFilters, setDraftFilters] = useState<OrderFilters>(emptyFilters);
  const [activeFilters, setActiveFilters] = useState<OrderFilters>(emptyFilters);
  const [loading, setLoading] = useState(false);
  const [statusChange, setStatusChange] = useState<StatusChangeRequest | null>(null);
  const [statusUpdating, setStatusUpdating] = useState(false);
  const [orderError, setOrderError] = useState('');
  const { t, i18n } = useTranslation();

  const loadOrders = useCallback(async () => {
    if (role === 'merchant' && !merchantId) {
      setOrders([]);
      setOrderError(t('manager.order list.missingMerchantProfile', 'Merchant profile could not be found.'));
      return;
    }

    setLoading(true);
    setOrderError('');
    try {
      const items = await fetchOrders();
      setOrders(orderRows(items, role, merchantId));
    } catch (error) {
      const errorMessage = getApiErrorMessage(error, 'Orders could not be loaded');
      setOrderError(errorMessage);
      message.error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [merchantId, role, t]);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  const filteredOrders = useMemo(
    () => filterRows(orders, activeFilters, role),
    [activeFilters, orders, role],
  );

  const handleOrderStatusChange = useCallback(async (targetOrderId: ApiId | undefined, status: OrderStatus) => {
    if (targetOrderId === undefined) {
      message.error('Order id is missing');
      return;
    }
    await updateOrderStatus(targetOrderId, status);
    message.success('Order status updated');
    await loadOrders();
  }, [loadOrders]);

  const handleItemStatusChange = useCallback(async (orderDetailId: ApiId | undefined, status: OrderStatus) => {
    if (orderDetailId === undefined) {
      message.error('Order item id is missing');
      return;
    }
    await updateOrderItemStatus(orderDetailId, status);
    message.success('Store order status updated');
    await loadOrders();
  }, [loadOrders]);

  const requestStatusChange = useCallback((record: OrderRow, status: OrderStatus) => {
    const currentStatus = role === 'merchant' ? record.itemStatus : record.orderStatus;
    if (status === currentStatus) return;
    setStatusChange({ record, status, currentStatus });
  }, [role]);

  const handleConfirmStatusChange = useCallback(async () => {
    if (!statusChange) return;
    setStatusUpdating(true);
    try {
      if (role === 'merchant') {
        await handleItemStatusChange(statusChange.record.orderDetailId, statusChange.status);
      } else {
        await handleOrderStatusChange(statusChange.record.orderId, statusChange.status);
      }
      setStatusChange(null);
    } catch (error) {
      message.error(getApiErrorMessage(error, 'Order status could not be updated'));
    } finally {
      setStatusUpdating(false);
    }
  }, [handleItemStatusChange, handleOrderStatusChange, role, statusChange]);

  const handleSearch = useCallback(() => {
    setActiveFilters(draftFilters);
  }, [draftFilters]);

  const handleReset = useCallback(() => {
    setDraftFilters(emptyFilters);
    setActiveFilters(emptyFilters);
  }, []);

  const columns = useMemo<OrderColumns>(() => {
    const nextColumns: OrderColumns = [
      {
        title: t('manager.order list.order data'),
        dataIndex: 'orderData',
        key: 'orderData',
        render: (value: OrderRow['orderData']) => formatDateTime(value, i18n.language),
      },
      {
        title: t('manager.order list.product name'),
        dataIndex: 'productName',
        key: 'productName',
      },
      {
        title: t('manager.order list.quantity'),
        dataIndex: 'quantity',
        key: 'quantity',
      },
      {
        title: t('manager.order list.product price'),
        dataIndex: 'productPrice',
        key: 'productPrice',
        render: (value: OrderRow['productPrice']) => formatCurrency(value, i18n.language),
      },
      {
        title: t('manager.order list.total amount'),
        key: 'totalAmount',
        render: (_: unknown, record: OrderRow) => formatCurrency(record.quantity * record.productPrice, i18n.language),
      },
      {
        title: role === 'merchant'
          ? t('manager.order list.storeStatus', 'Store status')
          : t('manager.order list.status'),
        dataIndex: role === 'merchant' ? 'itemStatus' : 'orderStatus',
        key: 'status',
        render: (status: OrderStatus, record: OrderRow) => (
          <Space>
            <Tag color={statusColors[status] || 'default'}>{status}</Tag>
            <Select
              size="small"
              value={status}
              options={statusOptions}
              style={{ width: 132 }}
              onChange={(value) => requestStatusChange(record, value)}
            />
          </Space>
        ),
      },
    ];

    if (role !== 'merchant') {
      nextColumns.splice(2, 0, {
        title: t('manager.order list.username'),
        dataIndex: 'userName',
        key: 'userName',
      });
    }

    if (role === 'admin') {
      nextColumns.splice(3, 0, {
        title: t('manager.product list.shop', 'Shop'),
        dataIndex: 'shopName',
        key: 'shopName',
        render: (shopName: OrderRow['shopName']) => shopName || 'Unassigned',
      });
    }

    return nextColumns;
  }, [i18n.language, requestStatusChange, role, t]);

  return (
    <AdminSurface
      eyebrow="Orders"
      title={role === 'merchant' ? t('manager.storeOrders', 'Store orders') : t('manager.order list.title', 'Order operations')}
      subtitle={role === 'merchant'
        ? t('manager.storeOrdersSubtitle', 'Review orders that include products from your shop.')
        : t('manager.order list.subtitle', 'Track buyer activity, product movement, and fulfillment state.')}
      actions={null}
    >
      {orderError && (
        <Alert
          type="error"
          showIcon
          style={{ marginBottom: 16 }}
          message={orderError}
        />
      )}

      <Space className="admin-filter-bar">
        {role !== 'merchant' ? (
          <Input
            placeholder={t('manager.order list.enter user name')}
            value={draftFilters.userName}
            onChange={(event) => setDraftFilters((current) => ({ ...current, userName: event.target.value }))}
            aria-label="Search orders by user name"
            style={{ width: 220 }}
          />
        ) : null}
        <DatePicker.RangePicker
          value={draftFilters.dateRange}
          onChange={(dates) => setDraftFilters((current) => ({ ...current, dateRange: dates }))}
          aria-label="Filter orders by date range"
        />
        <Select
          allowClear
          placeholder="Any status"
          value={draftFilters.status}
          options={statusOptions}
          onChange={(status) => setDraftFilters((current) => ({ ...current, status }))}
          aria-label="Filter orders by status"
          style={{ width: 170 }}
        />
        <Button type="primary" onClick={handleSearch}>{t('manager.order list.search')}</Button>
        <Button onClick={handleReset}>{t('manager.order list.reset')}</Button>
      </Space>
      <Table<OrderRow>
        loading={loading}
        columns={columns}
        dataSource={filteredOrders}
        rowKey="key"
        pagination={{ pageSize: 8 }}
        scroll={{ x: 1000 }}
        locale={{ emptyText: <Empty description="No orders match the current filters." /> }}
      />
      <Modal
        title="Update order status?"
        open={Boolean(statusChange)}
        onOk={handleConfirmStatusChange}
        onCancel={() => setStatusChange(null)}
        confirmLoading={statusUpdating}
        okText="Update status"
      >
        {statusChange && (
          <Space direction="vertical" size={4}>
            <span>{statusChange.record.productName}</span>
            <span>
              {statusChange.currentStatus} to {statusChange.status}
            </span>
          </Space>
        )}
      </Modal>
    </AdminSurface>
  );
};

export default OrderList;
