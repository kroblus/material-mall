import React, { useCallback, useEffect, useState } from 'react';
import { Button, DatePicker, Empty, Input, Modal, Select, Space, Table, Tag, message } from 'antd';
import moment from 'moment';
import { useTranslation } from 'react-i18next';
import { useSelector } from 'react-redux';
import { fetchOrders, updateOrderItemStatus, updateOrderStatus } from '../../api/orders';
import AdminSurface from '../../components/ui/AdminSurface';
import { formatCurrency } from '../../utils/formatCurrency';
import useMerchantProfile from '../../hooks/useMerchantProfile';

const statusColors = {
    Pending: 'blue',
    Processing: 'cyan',
    Shipped: 'orange',
    Delivered: 'green',
    Cancelled: 'red',
};

const statusOptions = [
    { label: 'Pending', value: 'Pending' },
    { label: 'Processing', value: 'Processing' },
    { label: 'Shipped', value: 'Shipped' },
    { label: 'Delivered', value: 'Delivered' },
    { label: 'Cancelled', value: 'Cancelled' },
];

const formatDateTime = (value, language) => {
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

const OrderList = () => {
    const { role } = useSelector((state) => state.user);
    const { merchantId } = useMerchantProfile();
    const [orders, setOrders] = useState([]);
    const [filteredOrders, setFilteredOrders] = useState([]);
    const [userName, setUserName] = useState('');
    const [dateRange, setDateRange] = useState([null, null]);
    const [statusFilter, setStatusFilter] = useState();
    const [loading, setLoading] = useState(false);
    const [statusChange, setStatusChange] = useState(null);
    const [statusUpdating, setStatusUpdating] = useState(false);
    const { t, i18n } = useTranslation();

    const loadOrders = useCallback(async () => {
        if (role === 'merchant' && !merchantId) {
            setOrders([]);
            setFilteredOrders([]);
            return;
        }

        setLoading(true);
        try {
            const items = await fetchOrders();
            const rows = items.flatMap((order) =>
                order.items
                  .filter((item) => role !== 'merchant' || String(item.merchantId) === String(merchantId))
                  .map((item) => ({
                    key: `${order.id}-${item.orderDetailId || item.productId}`,
                    orderId: order.id,
                    orderDetailId: item.orderDetailId,
                    orderData: order.orderDate,
                    userName: order.userName,
                    shopName: item.shopName,
                    productName: item.name,
                    quantity: item.quantity,
                    productPrice: Number(item.price),
                    orderStatus: order.status || 'Pending',
                    itemStatus: item.fulfillmentStatus || order.status || 'Pending',
                  }))
            );
            setOrders(rows);
            setFilteredOrders(rows);
        } catch (error) {
            message.error(error.response?.data?.message || 'Orders could not be loaded');
        } finally {
            setLoading(false);
        }
    }, [merchantId, role]);

    useEffect(() => {
        loadOrders();
    }, [loadOrders]);

    const handleOrderStatusChange = async (orderId, status) => {
        await updateOrderStatus(orderId, status);
        message.success('Order status updated');
        await loadOrders();
    };

    const handleItemStatusChange = async (orderDetailId, status) => {
        if (!orderDetailId) {
            message.error('Order item id is missing');
            return;
        }
        await updateOrderItemStatus(orderDetailId, status);
        message.success('Store order status updated');
        await loadOrders();
    };

    const requestStatusChange = (record, status) => {
        const currentStatus = role === 'merchant' ? record.itemStatus : record.orderStatus;
        if (status === currentStatus) return;
        setStatusChange({ record, status, currentStatus });
    };

    const handleConfirmStatusChange = async () => {
        if (!statusChange) return;
        setStatusUpdating(true);
        try {
            if (role === 'merchant') {
                await handleItemStatusChange(statusChange.record.orderDetailId, statusChange.status);
            } else {
                await handleOrderStatusChange(statusChange.record.orderId, statusChange.status);
            }
            setStatusChange(null);
        } finally {
            setStatusUpdating(false);
        }
    };

    const handleSearch = () => {
        let filtered = orders;

        if (userName) {
            filtered = filtered.filter(order =>
                order.userName.toLowerCase().includes(userName.toLowerCase())
            );
        }

        if (dateRange[0] && dateRange[1]) {
            filtered = filtered.filter(order =>
                moment(order.orderData).isBetween(dateRange[0], dateRange[1], 'days', '[]')
            );
        }

        if (statusFilter) {
            filtered = filtered.filter(order => (
                role === 'merchant' ? order.itemStatus === statusFilter : order.orderStatus === statusFilter
            ));
        }

        setFilteredOrders(filtered);
    };

    const handleReset = () => {
        setUserName('');
        setDateRange([null, null]);
        setStatusFilter();
        setFilteredOrders(orders);
    };

    const columns = [
        {
            title: t('manager.order list.order data'),
            dataIndex: 'orderData',
            key: 'orderData',
            render: (value) => formatDateTime(value, i18n.language),
        },
        {
            title: t('manager.order list.product name'),
            dataIndex: 'productName',
            key: 'productName',
        },
        {
            title: t('manager.order list.username'),
            dataIndex: 'userName',
            key: 'userName',
        },
        role === 'admin' && {
            title: t('manager.product list.shop', 'Shop'),
            dataIndex: 'shopName',
            key: 'shopName',
            render: (shopName) => shopName || 'Unassigned',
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
            render: (text) => formatCurrency(text, i18n.language),
        },
        {
            title: t('manager.order list.total amount'),
            key: 'totalAmount',
            render: (_, record) => {
                const totalAmount = record.quantity * record.productPrice;
                return formatCurrency(totalAmount, i18n.language);
            },
        },
        {
            title: role === 'merchant'
                ? t('manager.order list.storeStatus', 'Store status')
                : t('manager.order list.status'),
            dataIndex: role === 'merchant' ? 'itemStatus' : 'orderStatus',
            key: 'status',
            render: (status, record) => (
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
    ].filter(Boolean);

    return (
        <AdminSurface
            eyebrow="Orders"
            title={role === 'merchant' ? t('manager.storeOrders', 'Store orders') : t('manager.order list.title', 'Order operations')}
            subtitle={role === 'merchant'
                ? t('manager.storeOrdersSubtitle', 'Review orders that include products from your shop.')
                : t('manager.order list.subtitle', 'Track buyer activity, product movement, and fulfillment state.')}
        >
            <Space className="admin-filter-bar">
                <Input
                    placeholder={t('manager.order list.enter user name')}
                    value={userName}
                    onChange={(e) => setUserName(e.target.value)}
                    aria-label="Search orders by user name"
                    style={{ width: 220 }}
                />
                <DatePicker.RangePicker
                    value={dateRange}
                    onChange={(dates) => setDateRange(dates)}
                    aria-label="Filter orders by date range"
                />
                <Select
                    allowClear
                    placeholder="Any status"
                    value={statusFilter}
                    options={statusOptions}
                    onChange={setStatusFilter}
                    aria-label="Filter orders by status"
                    style={{ width: 170 }}
                />
                <Button type="primary" onClick={handleSearch}>{t('manager.order list.search')}</Button>
                <Button onClick={handleReset}>{t('manager.order list.reset')}</Button>
            </Space>
            <Table
                loading={loading}
                columns={columns}
                dataSource={filteredOrders}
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
