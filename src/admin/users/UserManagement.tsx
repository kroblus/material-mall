import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Button,
  Empty,
  Form,
  Input,
  Modal,
  Popconfirm,
  Space,
  Table,
  Tag,
  message,
} from 'antd';
import type { TableProps } from 'antd';
import { useSelector } from 'react-redux';
import type { ApiId, DeliveryPerson } from '../../api/commerce';
import type { Merchant, MerchantPayload } from '../../api/catalog';
import { getApiErrorMessage } from '../../api/errors';
import { fetchDeliveryPeople } from '../../api/deliveries';
import { fetchMerchants, updateMerchant } from '../../api/merchants';
import type { SessionUser, UserProfile } from '../../api/session';
import {
  deleteUser,
  fetchAdmins,
  fetchUsers,
  updateUser,
  type AdminAssignment,
  type UserAdminUpdatePayload,
} from '../../api/users';
import AdminSurface from '../../components/ui/AdminSurface';

type ManagedRole = 'buyer' | 'merchant' | 'deliveryman' | 'admin';

const roleColor: Record<ManagedRole, string> = {
  buyer: 'blue',
  merchant: 'purple',
  deliveryman: 'cyan',
  admin: 'red',
};

interface UserManagementState {
  user: {
    user: SessionUser;
  };
}

interface UserRow extends UserProfile {
  role: ManagedRole;
  merchant?: Merchant;
  deliveryPerson?: DeliveryPerson;
}

interface UserEditValues {
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber?: string;
  address?: string;
  shopName?: string;
  shopPhone?: string;
  shopDescription?: string;
}

type UserColumns = NonNullable<TableProps<UserRow>['columns']>;

const getRole = (
  user: UserProfile,
  merchantByUser: Map<string, Merchant>,
  deliveryByUser: Map<string, DeliveryPerson>,
  adminUserIds: Set<string>,
): ManagedRole => {
  const key = user.userId === undefined || user.userId === null ? '' : String(user.userId);
  if (adminUserIds.has(key)) return 'admin';
  if (merchantByUser.has(key)) return 'merchant';
  if (deliveryByUser.has(key)) return 'deliveryman';
  return 'buyer';
};

const getUserId = (user: UserProfile): ApiId | undefined => user.userId;

const getUserName = (user: UserProfile): string => (
  `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'Unnamed'
);

const mapByUserId = <T extends { user?: number | string | null }>(items: T[]): Map<string, T> => new Map(
  items
    .filter((item) => item.user !== undefined && item.user !== null)
    .map((item) => [String(item.user), item]),
);

const adminIds = (admins: AdminAssignment[]): Set<string> => new Set(
  admins
    .filter((admin) => admin.user !== undefined && admin.user !== null)
    .map((admin) => String(admin.user)),
);

const rowKey = (record: UserRow): string => String(record.userId ?? record.email ?? getUserName(record));

export default function UserManagement() {
  const currentUser = useSelector((state: UserManagementState) => state.user.user);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [merchants, setMerchants] = useState<Merchant[]>([]);
  const [deliveryPeople, setDeliveryPeople] = useState<DeliveryPerson[]>([]);
  const [admins, setAdmins] = useState<AdminAssignment[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [savingAction, setSavingAction] = useState(false);
  const [editingUser, setEditingUser] = useState<UserRow | null>(null);
  const [form] = Form.useForm<UserEditValues>();

  const merchantByUser = useMemo(() => mapByUserId(merchants), [merchants]);
  const deliveryByUser = useMemo(() => mapByUserId(deliveryPeople), [deliveryPeople]);
  const adminUserIds = useMemo(() => adminIds(admins), [admins]);

  const rows = useMemo<UserRow[]>(() => users
    .map((user) => ({
      ...user,
      role: getRole(user, merchantByUser, deliveryByUser, adminUserIds),
      merchant: user.userId === undefined ? undefined : merchantByUser.get(String(user.userId)),
      deliveryPerson: user.userId === undefined ? undefined : deliveryByUser.get(String(user.userId)),
    }))
    .filter((user) => user.role !== 'admin'), [adminUserIds, deliveryByUser, merchantByUser, users]);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [userItems, merchantItems, adminItems, deliveryPersonItems] = await Promise.all([
        fetchUsers(),
        fetchMerchants(),
        fetchAdmins(),
        fetchDeliveryPeople(),
      ]);
      setUsers(userItems);
      setMerchants(merchantItems);
      setAdmins(adminItems);
      setDeliveryPeople(deliveryPersonItems);
    } catch (error) {
      const errorMessage = getApiErrorMessage(error, 'Users could not be loaded');
      setLoadError(errorMessage);
      message.error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const handleEdit = (record: UserRow) => {
    setEditingUser(record);
    form.setFieldsValue({
      firstName: record.firstName || '',
      lastName: record.lastName || '',
      email: record.email || '',
      phoneNumber: record.phoneNumber || '',
      address: record.address || '',
      shopName: record.merchant?.shopName || '',
      shopPhone: record.merchant?.shopPhone || '',
      shopDescription: record.merchant?.shopDescription || '',
    });
  };

  const handleSave = async () => {
    if (!editingUser) return;
    const userId = getUserId(editingUser);
    if (userId === undefined || userId === null || userId === '') {
      message.error('User ID is missing');
      return;
    }

    const values = await form.validateFields();
    const userPayload: UserAdminUpdatePayload = {
      userId: Number(userId),
      firstName: values.firstName,
      lastName: values.lastName,
      email: values.email,
      phoneNumber: values.phoneNumber || '',
      address: values.address || '',
      createdAt: editingUser.createdAt || null,
    };

    setSavingAction(true);
    try {
      await updateUser(userId, userPayload);

      if (editingUser.role === 'merchant' && editingUser.merchant?.merchantId) {
        const merchantPayload: MerchantPayload = {
          shopName: values.shopName || '',
          shopPhone: values.shopPhone || '',
          shopDescription: values.shopDescription || '',
          shopStatus: editingUser.merchant.shopStatus || 'Pending',
          submittedAt: editingUser.merchant.submittedAt ?? null,
          reviewedAt: editingUser.merchant.reviewedAt ?? null,
          reviewNote: editingUser.merchant.reviewNote ?? null,
          paymentOnboardingStatus: editingUser.merchant.paymentOnboardingStatus || 'NOT_STARTED',
          wechatSubMerchantId: editingUser.merchant.wechatSubMerchantId || null,
          user: editingUser.merchant.user,
        };
        await updateMerchant(editingUser.merchant.merchantId, merchantPayload);
      }

      message.success('User updated');
      setEditingUser(null);
      await loadUsers();
    } catch (error) {
      message.error(getApiErrorMessage(error, 'User could not be updated'));
    } finally {
      setSavingAction(false);
    }
  };

  const handleDelete = async (record: UserRow) => {
    const userId = getUserId(record);
    if (userId === undefined || userId === null || userId === '') {
      message.error('User ID is missing');
      return;
    }
    if (String(userId) === String(currentUser?.userId)) {
      message.warning('You cannot delete your own account here');
      return;
    }

    try {
      await deleteUser(userId);
      message.success('User deleted');
      await loadUsers();
    } catch (error) {
      message.error(getApiErrorMessage(error, 'User could not be deleted because related records still exist'));
    }
  };

  const columns: UserColumns = [
    {
      title: 'Name',
      key: 'name',
      render: (_, record) => getUserName(record),
    },
    {
      title: 'Email',
      dataIndex: 'email',
      key: 'email',
      render: (email: UserRow['email']) => email || '-',
    },
    {
      title: 'Role',
      dataIndex: 'role',
      key: 'role',
      render: (role: ManagedRole) => <Tag color={roleColor[role] || 'default'}>{role}</Tag>,
    },
    {
      title: 'Phone',
      dataIndex: 'phoneNumber',
      key: 'phoneNumber',
      render: (phoneNumber: UserRow['phoneNumber']) => phoneNumber || '-',
    },
    {
      title: 'Role details',
      key: 'roleDetails',
      render: (_, record) => record.merchant?.shopName
        || (record.deliveryPerson ? `Delivery ${record.deliveryPerson.active ? 'active' : 'inactive'}` : '-'),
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
      subtitle="Edit buyer, merchant, and delivery account details, and remove accounts when no related records block deletion."
      actions={null}
    >
      {loadError && (
        <Alert
          type="error"
          showIcon
          style={{ marginBottom: 16 }}
          message={loadError}
        />
      )}

      <Table<UserRow>
        loading={loading}
        columns={columns}
        dataSource={rows}
        rowKey={rowKey}
        scroll={{ x: 900 }}
        pagination={{ pageSize: 8 }}
        locale={{ emptyText: <Empty description="No buyer, merchant, or delivery accounts yet." /> }}
      />

      <Modal
        title="Edit user"
        open={Boolean(editingUser)}
        onOk={handleSave}
        onCancel={() => setEditingUser(null)}
        confirmLoading={savingAction}
        destroyOnClose
      >
        <Form<UserEditValues> form={form} layout="vertical">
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
}
