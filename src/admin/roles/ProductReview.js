import React, { useEffect, useMemo, useState } from 'react';
import { Button, Empty, Form, Input, Modal, Popconfirm, Space, Table, Tag, Typography, message } from 'antd';
import { useTranslation } from 'react-i18next';
import {
  deleteProduct,
  fetchProducts,
  mapProductViewToPayload,
  updateProduct,
} from '../../api/products';
import AdminSurface from '../../components/ui/AdminSurface';
import ProductThumb from '../../components/ui/ProductThumb';
import { formatCurrency } from '../../utils/formatCurrency';

const formatDateTime = (value) => {
  if (!value) return '-';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '-' : date.toLocaleString();
};

const ProductReview = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [rejectingRecord, setRejectingRecord] = useState(null);
  const [selectedRowKeys, setSelectedRowKeys] = useState([]);
  const [batchRejectOpen, setBatchRejectOpen] = useState(false);
  const [batchLoading, setBatchLoading] = useState(false);
  const [rejectForm] = Form.useForm();
  const [batchRejectForm] = Form.useForm();
  const { t, i18n } = useTranslation();

  const selectedProducts = useMemo(() => (
    products.filter((product) => selectedRowKeys.includes(product.id))
  ), [products, selectedRowKeys]);

  const loadPending = async () => {
    setLoading(true);
    try {
      const items = await fetchProducts({ status: 'Pending' });
      setProducts(items || []);
      setSelectedRowKeys([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPending().catch(console.error);
  }, []);

  const handleAllow = async (record) => {
    await updateProduct(record.id, mapProductViewToPayload(record, { status: 'Approved', reviewNote: null }));
    message.success('Product approved');
    await loadPending();
  };

  const handleReject = async (record) => {
    setRejectingRecord(record);
    rejectForm.resetFields();
  };

  const handleRejectConfirm = async () => {
    const values = await rejectForm.validateFields();
    await updateProduct(rejectingRecord.id, mapProductViewToPayload(rejectingRecord, {
      status: 'Rejected',
      reviewNote: values.reviewNote,
    }));
    message.success('Product rejected');
    setRejectingRecord(null);
    await loadPending();
  };

  const handleBatchApprove = async () => {
    if (selectedProducts.length === 0) return;
    setBatchLoading(true);
    try {
      await Promise.all(selectedProducts.map((product) => (
        updateProduct(product.id, mapProductViewToPayload(product, { status: 'Approved', reviewNote: null }))
      )));
      message.success(`${selectedProducts.length} products approved`);
      await loadPending();
    } catch (error) {
      message.error(error.response?.data?.message || 'Products could not be approved');
    } finally {
      setBatchLoading(false);
    }
  };

  const handleBatchRejectConfirm = async () => {
    const values = await batchRejectForm.validateFields();
    setBatchLoading(true);
    try {
      await Promise.all(selectedProducts.map((product) => (
        updateProduct(product.id, mapProductViewToPayload(product, {
          status: 'Rejected',
          reviewNote: values.reviewNote,
        }))
      )));
      message.success(`${selectedProducts.length} products rejected`);
      setBatchRejectOpen(false);
      await loadPending();
    } catch (error) {
      message.error(error.response?.data?.message || 'Products could not be rejected');
    } finally {
      setBatchLoading(false);
    }
  };

  const handleDelete = async (record) => {
    try {
      await deleteProduct(record.id);
      message.success('Product deleted');
      await loadPending();
    } catch (error) {
      message.error(error.response?.data?.message || 'Product could not be deleted');
    }
  };

  const reviewActionColumn = {
    title: t('manager.product list.actions', 'Actions'),
    key: 'actions',
    width: 260,
    render: (_, record) => (
      <Space size="middle">
        <Popconfirm
          title="Approve this product?"
          description="Approved products will be visible in the storefront."
          onConfirm={() => handleAllow(record)}
          okText="Approve"
          cancelText="Cancel"
        >
          <Button ghost type="primary">
            {t('manager.product check.allow')}
          </Button>
        </Popconfirm>
        <Button onClick={() => handleReject(record)}>
          {t('manager.product check.not allowed')}
        </Button>
        <Popconfirm
          title="Delete this product?"
          description="This removes the product instead of sending it back for revision."
          onConfirm={() => handleDelete(record)}
          okText="Delete"
          cancelText="Cancel"
        >
          <Button danger>
            {t('manager.product list.delete', 'Delete')}
          </Button>
        </Popconfirm>
      </Space>
    ),
  };

  const columns = [
    {
      title: t('manager.product check.name'),
      dataIndex: 'name',
      key: 'name',
      width: 320,
      render: (name, record) => (
        <Space size={12}>
          <ProductThumb src={record.imageUrl} alt={name || 'Product'} size={52} />
          <Space direction="vertical" size={0}>
            <Typography.Text strong>{name || 'Unnamed product'}</Typography.Text>
            <Typography.Text type="secondary" style={{ maxWidth: 220 }} ellipsis>
              {record.description || 'No description'}
            </Typography.Text>
          </Space>
        </Space>
      ),
    },
    reviewActionColumn,
    {
      title: t('manager.product check.category'),
      dataIndex: 'category',
      key: 'category',
      width: 150,
    },
    {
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
      title: t('manager.product check.stock'),
      dataIndex: 'stock',
      key: 'stock',
      width: 100,
    },
    {
      title: t('manager.product list.submittedAt', 'Submitted at'),
      dataIndex: 'submittedAt',
      key: 'submittedAt',
      width: 170,
      render: formatDateTime,
    },
    {
      title: t('manager.product check.status'),
      dataIndex: 'status',
      key: 'status',
      width: 110,
      render: (status) => <Tag color="gold">{status || 'Pending'}</Tag>,
    },
  ];

  return (
    <AdminSurface
      eyebrow="Review"
      title={t('manager.product check.title')}
      subtitle={t('manager.product check.subtitle', 'Approve or reject pending listings before they reach the storefront.')}
      actions={(
        <Space wrap>
          <Typography.Text type="secondary">
            {selectedProducts.length} selected
          </Typography.Text>
          <Popconfirm
            title="Approve selected products?"
            description="Approved products will be visible in the storefront."
            onConfirm={handleBatchApprove}
            okText="Approve"
            cancelText="Cancel"
            disabled={selectedProducts.length === 0}
          >
            <Button type="primary" disabled={selectedProducts.length === 0} loading={batchLoading}>
              Approve selected
            </Button>
          </Popconfirm>
          <Button
            disabled={selectedProducts.length === 0}
            onClick={() => {
              batchRejectForm.resetFields();
              setBatchRejectOpen(true);
            }}
          >
            Reject selected
          </Button>
        </Space>
      )}
    >
      <Table
        loading={loading}
        columns={columns}
        dataSource={products}
        rowKey="id"
        rowSelection={{
          selectedRowKeys,
          onChange: setSelectedRowKeys,
        }}
        pagination={{ pageSize: 5 }}
        scroll={{ x: 1500 }}
        locale={{ emptyText: <Empty description="No products are waiting for review." /> }}
        bordered
      />
      <Modal
        title="Reject product"
        open={Boolean(rejectingRecord)}
        onOk={handleRejectConfirm}
        onCancel={() => setRejectingRecord(null)}
        destroyOnClose
      >
        <Form form={rejectForm} layout="vertical">
          <Form.Item label="Product">
            <Input value={rejectingRecord?.name || ''} disabled />
          </Form.Item>
          <Form.Item
            name="reviewNote"
            label="Reason"
            rules={[{ required: true, message: 'Please explain why this product was rejected' }]}
          >
            <Input.TextArea rows={4} placeholder="Tell the merchant what needs to change." />
          </Form.Item>
        </Form>
      </Modal>
      <Modal
        title="Reject selected products"
        open={batchRejectOpen}
        onOk={handleBatchRejectConfirm}
        onCancel={() => setBatchRejectOpen(false)}
        confirmLoading={batchLoading}
        destroyOnClose
      >
        <Form form={batchRejectForm} layout="vertical">
          <Form.Item label="Products">
            <Input value={`${selectedProducts.length} selected`} disabled />
          </Form.Item>
          <Form.Item
            name="reviewNote"
            label="Reason"
            rules={[{ required: true, message: 'Please explain why these products were rejected' }]}
          >
            <Input.TextArea rows={4} placeholder="Tell merchants what needs to change." />
          </Form.Item>
        </Form>
      </Modal>
    </AdminSurface>
  );
};

export default ProductReview;
