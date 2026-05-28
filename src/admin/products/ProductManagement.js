import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Button, Empty, Form, Input, InputNumber, Modal, Popconfirm, Select, Space, Tag, Tooltip, Typography, message } from 'antd';
import { Table } from 'antd';
import { useTranslation } from 'react-i18next';
import { useSelector } from 'react-redux';
import { useSearchParams } from 'react-router-dom';
import apiClient from '../../api/client';
import {
  deleteProduct,
  fetchProducts,
  mapProductViewToPayload,
  updateProduct,
} from '../../api/products';
import AdminSurface from '../../components/ui/AdminSurface';
import ProductThumb from '../../components/ui/ProductThumb';
import useMerchantProfile from '../../hooks/useMerchantProfile';
import { formatCurrency } from '../../utils/formatCurrency';

const statusColor = {
  Approved: 'green',
  Pending: 'gold',
  Rejected: 'red',
};

const statusOptions = [
  { label: 'Approved', value: 'Approved' },
  { label: 'Pending', value: 'Pending' },
  { label: 'Rejected', value: 'Rejected' },
];

const formatDateTime = (value) => {
  if (!value) return '-';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '-' : date.toLocaleString();
};

const getProgressText = (record) => {
  if (record.status === 'Approved') {
    return 'Approved';
  }
  if (record.status === 'Rejected') {
    return record.reviewNote || 'Rejected. No reason was provided.';
  }
  return `Submitted ${formatDateTime(record.submittedAt)}`;
};

export default function ProductManagement() {
  const { t, i18n } = useTranslation();
  const { role, user } = useSelector((state) => state.user);
  const { merchantId, shopStatus, reviewNote } = useMerchantProfile();
  const [searchParams, setSearchParams] = useSearchParams();
  const [dataSource, setDataSource] = useState([]);
  const [data, setData] = useState([]);
  const [categories, setCategories] = useState([]);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [loading, setLoading] = useState(false);
  const [form] = Form.useForm();
  const [editForm] = Form.useForm();

  const categoryOptions = useMemo(
    () => categories.map((category) => ({
      label: category.categoryName,
      value: category.categoryId,
    })),
    [categories]
  );

  const filterValues = useMemo(() => ({
    name: searchParams.get('name') || '',
    status: searchParams.get('status') || undefined,
    categoryId: searchParams.get('categoryId') ? Number(searchParams.get('categoryId')) : undefined,
  }), [searchParams]);

  const applyFilters = useCallback((items, values) => {
    const keyword = (values.name || '').trim().toLowerCase();
    return (items || []).filter((item) => {
      const matchesKeyword = keyword ? item.name?.toLowerCase().includes(keyword) : true;
      const matchesStatus = values.status ? item.status === values.status : true;
      const matchesCategory = values.categoryId ? String(item.categoryId) === String(values.categoryId) : true;
      return matchesKeyword && matchesStatus && matchesCategory;
    });
  }, []);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const scope = role === 'merchant'
        ? (merchantId ? { merchantId } : { userId: user?.userId })
        : {};
      const items = await fetchProducts(scope);
      setDataSource(items || []);
      setData(items || []);
    } finally {
      setLoading(false);
    }
  }, [merchantId, role, user?.userId]);

  useEffect(() => {
    loadProducts().catch(console.error);
    apiClient.get('/api/categories')
      .then((response) => setCategories(response.data || []))
      .catch(console.error);
  }, [loadProducts]);

  useEffect(() => {
    form.setFieldsValue(filterValues);
    setData(applyFilters(dataSource, filterValues));
  }, [applyFilters, dataSource, filterValues, form]);

  const handleEdit = (record) => {
    setEditingRecord(record);
    editForm.setFieldsValue({
      name: record.name,
      categoryId: record.categoryId,
      description: record.description,
      price: Number(record.price || 0),
      stock: Number(record.stock || 0),
      sales: Number(record.sales || 0),
      status: record.status || 'Pending',
      imageUrl: record.imageUrl,
    });
    setIsModalVisible(true);
  };

  const handleDelete = async (id) => {
    try {
      await deleteProduct(id);
      message.success('Product deleted');
      await loadProducts();
    } catch (error) {
      message.error(error.response?.data?.message || 'Product could not be deleted');
    }
  };

  const handleModalOk = async () => {
    const values = await editForm.validateFields();
    const nextValues = role === 'merchant'
      ? { ...values, status: 'Pending', merchantId: editingRecord.merchantId || merchantId }
      : values;
    await updateProduct(editingRecord.id, mapProductViewToPayload(editingRecord, nextValues));
    message.success('Product updated');
    setIsModalVisible(false);
    setEditingRecord(null);
    await loadProducts();
  };

  const productActionColumn = {
    title: t('manager.product list.actions'),
    key: 'actions',
    width: role === 'admin' ? 160 : 88,
    render: (_, record) => (
      <Space size="middle">
        <Button type="primary" onClick={() => handleEdit(record)}>
          {t('manager.product list.edit')}
        </Button>
        {role === 'admin' && (
          <Popconfirm
            title={t('manager.product list.confirm delete')}
            onConfirm={() => handleDelete(record.id)}
            okText={t('manager.product list.yes')}
            cancelText={t('manager.product list.no')}
          >
            <Button type="primary" danger>
              {t('manager.product list.delete')}
            </Button>
          </Popconfirm>
        )}
      </Space>
    ),
  };

  const columns = [
    {
      title: t('manager.product list.name'),
      dataIndex: 'name',
      key: 'name',
      width: 280,
      render: (name, record) => (
        <Space size={12}>
          <ProductThumb src={record.imageUrl} alt={name || 'Product'} />
          <Space direction="vertical" size={0}>
            <Typography.Text strong>{name || 'Unnamed product'}</Typography.Text>
            <Typography.Text type="secondary" style={{ maxWidth: 190 }} ellipsis>
              {record.description || 'No description'}
            </Typography.Text>
          </Space>
        </Space>
      ),
    },
    productActionColumn,
    {
      title: t('manager.product list.category'),
      dataIndex: 'category',
      key: 'category',
      width: 140,
    },
    role === 'admin' && {
      title: t('manager.product list.shop', 'Shop'),
      dataIndex: 'shopName',
      key: 'shopName',
      width: 140,
      render: (shopName) => shopName || 'Unassigned',
    },
    {
      title: t('manager.product add.price', 'Price'),
      dataIndex: 'price',
      key: 'price',
      width: 120,
      render: (value) => formatCurrency(value, i18n.language),
    },
    {
      title: t('manager.product list.stock'),
      dataIndex: 'stock',
      key: 'stock',
      width: 100,
    },
    {
      title: t('product.sales', 'Sales'),
      dataIndex: 'sales',
      key: 'sales',
      width: 100,
      render: (value) => Number(value || 0).toLocaleString(i18n.language),
    },
    {
      title: t('manager.product list.status'),
      dataIndex: 'status',
      key: 'status',
      width: 130,
      render: (status) => (
        <Tag color={statusColor[status] || 'default'}>{status || 'Pending'}</Tag>
      ),
    },
    {
      title: t('manager.product list.reviewProgress', 'Review progress'),
      key: 'reviewProgress',
      width: 180,
      render: (_, record) => (
        <Space direction="vertical" size={0}>
          <Tooltip title={record.reviewNote || undefined}>
            <Typography.Text strong={record.status === 'Rejected'} type={record.status === 'Rejected' ? 'danger' : undefined}>
              {getProgressText(record)}
            </Typography.Text>
          </Tooltip>
          {record.status !== 'Pending' && (
            <Typography.Text type="secondary">
              Reviewed {formatDateTime(record.reviewedAt)}
            </Typography.Text>
          )}
        </Space>
      ),
    },
  ].filter(Boolean);

  const handleFinish = (values) => {
    const nextParams = new URLSearchParams();
    if (values.name?.trim()) nextParams.set('name', values.name.trim());
    if (values.status) nextParams.set('status', values.status);
    if (values.categoryId) nextParams.set('categoryId', values.categoryId);
    setSearchParams(nextParams);
    setData(applyFilters(dataSource, values));
  };

  const emptyDescription = role === 'merchant'
    ? 'No products from your shop match these filters.'
    : 'No products match the current filters.';

  return (
    <AdminSurface
      eyebrow="Catalog"
      title={role === 'merchant' ? t('manager.myProducts', 'My products') : t('manager.product list.title', 'Product inventory')}
      subtitle={role === 'merchant'
        ? t('manager.myProductsSubtitle', 'Track review progress and update the listings attached to your shop.')
        : t('manager.product list.subtitle', 'Review, search, and refine the products that appear in the storefront.')}
    >
      {role === 'merchant' && shopStatus !== 'Approved' && (
        <Alert
          type={shopStatus === 'Rejected' ? 'error' : 'warning'}
          showIcon
          style={{ marginBottom: 20 }}
          message={(
            <Space wrap>
              <span>Shop is not approved yet</span>
              <Tag color={shopStatus === 'Rejected' ? 'red' : 'gold'}>{shopStatus || 'Pending'}</Tag>
            </Space>
          )}
          description={shopStatus === 'Rejected'
            ? (reviewNote || 'Update your shop profile and submit it again before publishing new products.')
            : 'You can track existing listings here, but publishing new products is locked until an administrator approves your shop.'}
        />
      )}
      <Form
        name="search"
        layout="inline"
        form={form}
        onFinish={handleFinish}
        initialValues={{ name: '' }}
        style={{ marginBottom: 20, rowGap: 12 }}
      >
        <Form.Item name="name" label={t('manager.product list.name')}>
          <Input placeholder={t('manager.product list.enter')} aria-label="Search product name" />
        </Form.Item>
        <Form.Item name="status" label={t('manager.product list.status')}>
          <Select
            allowClear
            placeholder="Any status"
            options={statusOptions}
            style={{ minWidth: 150 }}
            aria-label="Filter products by status"
          />
        </Form.Item>
        <Form.Item name="categoryId" label={t('manager.product list.category')}>
          <Select
            allowClear
            placeholder="Any category"
            options={categoryOptions}
            style={{ minWidth: 170 }}
            aria-label="Filter products by category"
          />
        </Form.Item>
        <Form.Item>
          <Button type="primary" htmlType="submit">
            {t('manager.product list.search')}
          </Button>
          <Button
            onClick={() => {
              form.resetFields();
              setSearchParams({});
              setData(dataSource);
            }}
            style={{ marginLeft: 10 }}
          >
            {t('manager.product list.remove')}
          </Button>
        </Form.Item>
      </Form>

      <Table
        loading={loading}
        dataSource={data}
        columns={columns}
        rowKey="id"
        scroll={{ x: 1350 }}
        pagination={{ pageSize: 8 }}
        locale={{ emptyText: <Empty description={emptyDescription} /> }}
      />

      <Modal
        title={t('manager.product list.edit product')}
        open={isModalVisible}
        onOk={handleModalOk}
        onCancel={() => setIsModalVisible(false)}
      >
        <Form form={editForm} layout="vertical" name="edit_product_form">
          <Form.Item name="name" label={t('manager.product list.name')} rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="categoryId" label={t('manager.product list.category')} rules={[{ required: true }]}>
            <Select options={categoryOptions} />
          </Form.Item>
          <Form.Item name="description" label={t('manager.product list.description')}>
            <Input.TextArea rows={4} />
          </Form.Item>
          <Form.Item name="price" label={t('manager.product add.price', 'Price')} rules={[{ required: true }]}>
            <InputNumber min={0.01} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="stock" label={t('manager.product list.stock')} rules={[{ required: true }]}>
            <InputNumber min={0} precision={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="sales" label={t('product.sales', 'Sales')}>
            <InputNumber min={0} precision={0} style={{ width: '100%' }} />
          </Form.Item>
          {role === 'admin' && (
            <Form.Item name="status" label={t('manager.product list.status')} rules={[{ required: true }]}>
              <Select
                options={[
                  { label: 'Pending', value: 'Pending' },
                  { label: 'Approved', value: 'Approved' },
                  { label: 'Rejected', value: 'Rejected' },
                ]}
              />
            </Form.Item>
          )}
          <Form.Item name="imageUrl" label={t('manager.product add.imageUrl', 'Image URL')}>
            <Input />
          </Form.Item>
        </Form>
      </Modal>
    </AdminSurface>
  );
}
