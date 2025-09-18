import React, {useState} from 'react';
import {Button, Input, Space, Table, Tag, DatePicker} from 'antd';
import moment from 'moment';
import {getOrderData} from "../../data/orderData";
import {getProductById} from "../../data/productGetter";
import {getUserById} from "../../data/userGetter";
import { useTranslation } from 'react-i18next';

const orders = getOrderData().map(order => ({
    orderData: order.orderData,
    userName: getUserById(order.userId).name,
    productName: getProductById(order.productId).name,
    quantity: order.quantity,
    productPrice: getProductById(order.productId).price,
    status: order.status
}));

const statusColors = {
    pending: 'blue',
    shipped: 'orange',
    delivered: 'green',
    cancelled: 'red',
};

const OrderList = () => {
    const [filteredOrders, setFilteredOrders] = useState(orders);
    const [userName, setUserName] = useState('');
    const [dateRange, setDateRange] = useState([null, null]);
    const { t } = useTranslation();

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

        setFilteredOrders(filtered);
    };

    const handleReset = () => {
        setUserName('');
        setDateRange([null, null]);
        setFilteredOrders(orders);
    };

    const columns = [
        {
            title: t('manager.order list.order data'),
            dataIndex: 'orderData',
            key: 'orderData',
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
        {
            title: t('manager.order list.quantity'),
            dataIndex: 'quantity',
            key: 'quantity',
        },
        {
            title: t('manager.order list.product price'),
            dataIndex: 'productPrice',
            key: 'productPrice',
            render: (text) => `$${text.toFixed(2)}`,
        },
        {
            title: t('manager.order list.total amount'),
            key: 'totalAmount',
            render: (_, record) => {
                const totalAmount = record.quantity * record.productPrice;
                return `$${totalAmount.toFixed(2)}`;
            },
        },
        {
            title: t('manager.order list.status'),
            dataIndex: 'status',
            key: 'status',
            render: (status) => (
                <Tag color={statusColors[status]}>{t(`manager.order list.${status}`)}</Tag>
            ),
        },
    ];

    return (
        <>
            <Space style={{ marginBottom: 16 }}>
                <Input
                    placeholder={t('manager.order list.enter user name')}
                    value={userName}
                    onChange={(e) => setUserName(e.target.value)}
                />
                {/* eslint-disable-next-line react/jsx-no-undef */}
                <DatePicker.RangePicker
                    value={dateRange}
                    onChange={(dates) => setDateRange(dates)}
                />
                <Button type="primary" onClick={handleSearch}>{t('manager.order list.search')}</Button>
                <Button onClick={handleReset}>{t('manager.order list.reset')}</Button>
            </Space>
            <Table style={{ marginRight: '10px', marginLeft: '10px' }} columns={columns} dataSource={filteredOrders} />
        </>

    );
};

export default OrderList;
