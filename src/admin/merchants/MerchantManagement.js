import React, { useEffect, useMemo, useState } from 'react';
import { Button, Empty, Form, Input, Modal, Popconfirm, Space, Table, Tag, Typography, message } from 'antd';
import apiClient from '../../api/client';
import { fetchMerchants, updateMerchant, updateMerchantStatus } from '../../api/merchants';
import AdminSurface from '../../components/ui/AdminSurface';

const { Text } = Typography;

const statusColor = {
  Pending: 'gold',
  Approved: 'green',
  Rejected: 'red',
};

const formatDateTime = (value) => {
  if (!value) return '-';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '-' : date.toLocaleString();
};

const MerchantManagement = () => {
  const [merchants, setMerchants] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [editingMerchant, setEditingMerchant] = useState(null);
  const [rejectingMerchant, setRejectingMerchant] = useState(null);
  const [editForm] = Form.useForm();
  const [rejectForm] = Form.useForm();

  const usersById = useMemo(() => new Map(
    users.map((user) => [user.userId, user])
  ), [users]);

  const rows = useMemo(() => merchants.map((merchant) => {
    const owner = usersById.get(merchant.user);
    return {
      ...merchant,
      ownerName: owner ? `${owner.firstName || ''} ${owner.lastName || ''}`.trim() : '',
      ownerEmail: owner?.email || '',
    };
  }), [merchants, usersById]);

  const loadMerchants = async () => {
    setLoading(true);
    try {
      const [merchantItems, usersResponse] = await Promise.all([
        fetchMerchants(),
        apiClient.get('/api/users'),
      ]);
      setMerchants(merchantItems || []);
      setUsers(usersResponse.data || []);
    } catch (error) {
      message.error(error.response?.data?.message || 'Merchants could not be loaded');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMerchants();
  }, []);

  const openEdit = (record) => {
    setEditingMerchant(record);
    editForm.setFieldsValue({
      shopName: record.shopName,
      shopPhone: record.shopPhone,
      shopDescription: record.shopDescription,
    });
  };

  const handleSave = async () => {
    const values = await editForm.validateFields();
    await updateMerchant(editingMerchant.merchantId, {
      ...editingMerchant,
      shopName: values.shopName,
      shopPhone: values.shopPhone,
      shopDescription: values.shopDescription,
    });
    message.success('Merchant updated');
    setEditingMerchant(null);
    await loadMerchants();
  };

  const handleApprove = async (record) => {
    await updateMerchantStatus(record.merchantId, 'Approved');
    message.success('Merchant approved');
    await loadMerchants();
  };

  const openReject = (record) => {
    setRejectingMerchant(record);
    rejectForm.resetFields();
  };

  const handleReject = async () => {
    const values = await rejectForm.validateFields();
    await updateMerchantStatus(rejectingMerchant.merchantId, 'Rejected', values.reviewNote);
    message.success('Merchant rejected');
    setRejectingMerchant(null);
    await loadMerchants();
  };

  const columns = [
    {
      title: 'Shop',
      dataIndex: 'shopName',
      key: 'shopName',
      render: (shopName, record) => (
        <Space direction="vertical" size={0}>
          <Text strong>{shopName || 'Unnamed shop'}</Text>
          <Text type="secondary">{record.shopPhone || '-'}</Text>
        </Space>
      ),
    },
    {
      title: 'Owner',
      key: 'owner',
      render: (_, record) => (
        <Space direction="vertical" size={0}>
          <Text>{record.ownerName || 'Unknown user'}</Text>
          <Text type="secondary">{record.ownerEmail || '-'}</Text>
        </Space>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'shopStatus',
      key: 'shopStatus',
      render: (status, record) => (
        <Space direction="vertical" size={0}>
          <Tag color={statusColor[status] || 'default'}>{status || 'Pending'}</Tag>
          {record.reviewNote && <Text type="danger">{record.reviewNote}</Text>}
        </Space>
      ),
    },
    {
      title: 'Review dates',
      key: 'reviewDates',
      render: (_, record) => (
        <Space direction="vertical" size={0}>
          <Text>Submitted: {formatDateTime(record.submittedAt)}</Text>
          <Text type="secondary">Reviewed: {formatDateTime(record.reviewedAt)}</Text>
        </Space>
      ),
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_, record) => (
        <Space wrap>
          <Popconfirm
            title="Approve this merchant?"
            description="Approved merchants can publish products for review."
            onConfirm={() => handleApprove(record)}
            okText="Approve"
            cancelText="Cancel"
          >
            <Button type="primary" disabled={record.shopStatus === 'Approved'}>Approve</Button>
          </Popconfirm>
          <Button onClick={() => openReject(record)}>Reject</Button>
          <Button onClick={() => openEdit(record)}>Edit</Button>
        </Space>
      ),
    },
  ];

  return (
    <AdminSurface
      eyebrow="Merchants"
      title="Merchant management"
      subtitle="Review shop applications, update shop details, and keep seller access legible."
    >
      <Table
        loading={loading}
        columns={columns}
        dataSource={rows}
        rowKey="merchantId"
        scroll={{ x: 1000 }}
        pagination={{ pageSize: 8 }}
        locale={{ emptyText: <Empty description="No merchant applications yet." /> }}
      />

      <Modal
        title="Edit merchant"
        open={Boolean(editingMerchant)}
        onOk={handleSave}
        onCancel={() => setEditingMerchant(null)}
        destroyOnClose
      >
        <Form form={editForm} layout="vertical">
          <Form.Item name="shopName" label="Shop name" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="shopPhone" label="Shop phone" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="shopDescription" label="Shop description" rules={[{ required: true }]}>
            <Input.TextArea rows={4} />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="Reject merchant"
        open={Boolean(rejectingMerchant)}
        onOk={handleReject}
        onCancel={() => setRejectingMerchant(null)}
        destroyOnClose
      >
        <Form form={rejectForm} layout="vertical">
          <Form.Item label="Shop">
            <Input value={rejectingMerchant?.shopName || ''} disabled />
          </Form.Item>
          <Form.Item
            name="reviewNote"
            label="Reason"
            rules={[{ required: true, message: 'Please explain why this merchant was rejected' }]}
          >
            <Input.TextArea rows={4} placeholder="Tell the merchant what needs to change." />
          </Form.Item>
        </Form>
      </Modal>
    </AdminSurface>
  );
};

export default MerchantManagement;
