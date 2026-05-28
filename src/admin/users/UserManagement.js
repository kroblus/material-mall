import React, { useEffect, useMemo, useState } from 'react';
import { Button, Empty, Form, Input, Modal, Popconfirm, Space, Table, Tag, message } from 'antd';
import { useSelector } from 'react-redux';
import apiClient from '../../api/client';
import AdminSurface from '../../components/ui/AdminSurface';

const roleColor = {
  buyer: 'blue',
  merchant: 'purple',
};

const getRole = (user, merchantByUser, adminUserIds) => {
  if (adminUserIds.has(user.userId)) return 'admin';
  if (merchantByUser.has(user.userId)) return 'merchant';
  return 'buyer';
};

const UserManagement = () => {
  const currentUser = useSelector((state) => state.user.user);
  const [users, setUsers] = useState([]);
  const [merchants, setMerchants] = useState([]);
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [form] = Form.useForm();

  const merchantByUser = useMemo(() => new Map(
    merchants.map((merchant) => [merchant.user, merchant])
  ), [merchants]);

  const adminUserIds = useMemo(() => new Set(
    admins.map((admin) => admin.user)
  ), [admins]);

  const rows = useMemo(() => users
    .map((user) => ({
      ...user,
      role: getRole(user, merchantByUser, adminUserIds),
      merchant: merchantByUser.get(user.userId),
    }))
    .filter((user) => user.role !== 'admin'), [users, merchantByUser, adminUserIds]);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const [usersResponse, merchantsResponse, adminsResponse] = await Promise.all([
        apiClient.get('/api/users'),
        apiClient.get('/api/merchants'),
        apiClient.get('/api/admins'),
      ]);
      setUsers(usersResponse.data || []);
      setMerchants(merchantsResponse.data || []);
      setAdmins(adminsResponse.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers().catch((error) => message.error(error.response?.data?.message || 'Users could not be loaded'));
  }, []);

  const handleEdit = (record) => {
    setEditingUser(record);
    form.setFieldsValue({
      firstName: record.firstName,
      lastName: record.lastName,
      email: record.email,
      phoneNumber: record.phoneNumber,
      address: record.address,
      shopName: record.merchant?.shopName,
      shopPhone: record.merchant?.shopPhone,
      shopDescription: record.merchant?.shopDescription,
    });
  };

  const handleSave = async () => {
    const values = await form.validateFields();
    await apiClient.put(`/api/users/${editingUser.userId}`, {
      userId: editingUser.userId,
      firstName: values.firstName,
      lastName: values.lastName,
      email: values.email,
      password: editingUser.password,
      phoneNumber: values.phoneNumber,
      address: values.address,
      createdAt: editingUser.createdAt,
    });

    if (editingUser.role === 'merchant' && editingUser.merchant) {
      await apiClient.put(`/api/merchants/${editingUser.merchant.merchantId}`, {
        ...editingUser.merchant,
        shopName: values.shopName,
        shopPhone: values.shopPhone,
        shopDescription: values.shopDescription,
      });
    }

    message.success('User updated');
    setEditingUser(null);
    await loadUsers();
  };

  const handleDelete = async (record) => {
    if (String(record.userId) === String(currentUser?.userId)) {
      message.warning('You cannot delete your own account here');
      return;
    }

    try {
      await apiClient.delete(`/api/users/${record.userId}`);
      message.success('User deleted');
      await loadUsers();
    } catch (error) {
      message.error(error.response?.data?.message || 'User could not be deleted because related records still exist');
    }
  };

  const columns = [
    {
      title: 'Name',
      key: 'name',
      render: (_, record) => `${record.firstName || ''} ${record.lastName || ''}`.trim() || 'Unnamed',
    },
    {
      title: 'Email',
      dataIndex: 'email',
      key: 'email',
    },
    {
      title: 'Role',
      dataIndex: 'role',
      key: 'role',
      render: (role) => <Tag color={roleColor[role] || 'default'}>{role}</Tag>,
    },
    {
      title: 'Phone',
      dataIndex: 'phoneNumber',
      key: 'phoneNumber',
    },
    {
      title: 'Shop',
      key: 'shop',
      render: (_, record) => record.merchant?.shopName || '-',
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_, record) => (
        <Space>
          <Button type="primary" onClick={() => handleEdit(record)}>Edit</Button>
          <Popconfirm
            title="Delete this user?"
            description="Related orders, carts, products, or shop records may prevent deletion."
            onConfirm={() => handleDelete(record)}
          >
            <Button danger>Delete</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <AdminSurface
      eyebrow="Users"
      title="User management"
      subtitle="Edit buyer and merchant account details, and remove accounts when no related records block deletion."
    >
      <Table
        loading={loading}
        columns={columns}
        dataSource={rows}
        rowKey="userId"
        scroll={{ x: 900 }}
        pagination={{ pageSize: 8 }}
        locale={{ emptyText: <Empty description="No buyer or merchant accounts yet." /> }}
      />

      <Modal
        title="Edit user"
        open={Boolean(editingUser)}
        onOk={handleSave}
        onCancel={() => setEditingUser(null)}
        destroyOnClose
      >
        <Form form={form} layout="vertical">
          <Form.Item name="firstName" label="First name" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="lastName" label="Last name" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="email" label="Email" rules={[{ required: true }, { type: 'email' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="phoneNumber" label="Phone">
            <Input />
          </Form.Item>
          <Form.Item name="address" label="Address">
            <Input.TextArea rows={3} />
          </Form.Item>

          {editingUser?.role === 'merchant' && (
            <>
              <Form.Item name="shopName" label="Shop name" rules={[{ required: true }]}>
                <Input />
              </Form.Item>
              <Form.Item name="shopPhone" label="Shop phone">
                <Input />
              </Form.Item>
              <Form.Item name="shopDescription" label="Shop description">
                <Input.TextArea rows={3} />
              </Form.Item>
            </>
          )}
        </Form>
      </Modal>
    </AdminSurface>
  );
};

export default UserManagement;
