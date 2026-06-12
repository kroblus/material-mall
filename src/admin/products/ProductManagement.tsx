import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Button,
  Empty,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Select,
  Space,
  Tag,
  Tooltip,
  Typography,
  message,
} from 'antd';
import { Table } from 'antd';
import type { TableProps } from 'antd';
import { useTranslation } from 'react-i18next';
import { useSelector } from 'react-redux';
import { useSearchParams } from 'react-router-dom';
import apiClient from '../../api/client';
import { asArray, type ApiId } from '../../api/commerce';
import type { ProductQuery, ProductStatus, ProductView } from '../../api/catalog';
import { getApiErrorMessage } from '../../api/errors';
import {
  deleteProduct,
  fetchProducts,
  mapProductViewToPayload,
  updateProduct,
} from '../../api/products';
import type { SessionUser, UserRole } from '../../api/session';
import AdminSurface from '../../components/ui/AdminSurface';
import ProductThumb from '../../components/ui/ProductThumb';
import useMerchantProfile from '../../hooks/useMerchantProfile';
import { formatCurrency } from '../../shared/lib/formatCurrency';

const statusColor: Record<string, string> = {
  Approved: 'green',
  Pending: 'gold',
  Rejected: 'red',
};

const statusOptions: Array<{ label: ProductStatus; value: ProductStatus }> = [
  { label: 'Approved', value: 'Approved' },
  { label: 'Pending', value: 'Pending' },
  { label: 'Rejected', value: 'Rejected' },
];

interface ProductManagementState {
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

interface CategoryView {
  categoryId?: number;
  categoryName?: string;
}

interface ProductFilterValues {
  name?: string;
  status?: ProductStatus;
  categoryId?: number;
}

interface ProductEditValues {
  name: string;
  categoryId?: number;
  description?: string;
  price: number;
  stock: number;
  sales?: number;
  status?: ProductStatus;
  imageUrl?: string;
}

type ProductColumns = NonNullable<TableProps<ProductView>['columns']>;

const formatDateTime = (value?: string | null): string => {
  if (!value) return '-';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '-' : date.toLocaleString();
};

const getProductId = (record: ProductView): ApiId | undefined => record.id ?? record.productId;

const getProductName = (record: ProductView): string => record.name || record.productName || '';

const getProductStatus = (record: ProductView): ProductStatus => record.status || record.productStatus || 'Pending';

const getProductImageUrl = (record: ProductView): string | undefined => record.imageUrl || record.productImageUrl;

const getProductStock = (record: ProductView): number => Number(record.stock ?? record.stockQuantity ?? 0);

const getProductCategoryId = (record: ProductView): number | undefined => {
  if (record.categoryId !== undefined) return record.categoryId;
  return typeof record.category === 'number' ? record.category : undefined;
};

const getProductCategoryName = (record: ProductView): string => (
  typeof record.category === 'string' ? record.category : ''
);

const getProgressText = (record: ProductView): string => {
  const status = getProductStatus(record);
  if (status === 'Approved') {
    return 'Approved';
  }
  if (status === 'Rejected') {
    return record.reviewNote || 'Rejected. No reason was provided.';
  }
  return `Submitted ${formatDateTime(record.submittedAt)}`;
};

const readCategoryIdParam = (value: string | null): number | undefined => {
  if (!value) return undefined;
  const id = Number(value);
  return Number.isFinite(id) ? id : undefined;
};

export default function ProductManagement() {
  const { t, i18n } = useTranslation();
  const { role, user } = useSelector((state: ProductManagementState) => state.user);
  const { merchantId, shopStatus, reviewNote } = useMerchantProfile() as MerchantProfileState;
  const [searchParams, setSearchParams] = useSearchParams();
  const [dataSource, setDataSource] = useState<ProductView[]>([]);
  const [categories, setCategories] = useState<CategoryView[]>([]);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [editingRecord, setEditingRecord] = useState<ProductView | null>(null);
  const [loading, setLoading] = useState(false);
  const [productError, setProductError] = useState('');
  const [categoryError, setCategoryError] = useState('');
  const [form] = Form.useForm<ProductFilterValues>();
  const [editForm] = Form.useForm<ProductEditValues>();

  const categoryOptions = useMemo(
    () => categories
      .filter((category) => category.categoryId !== undefined)
      .map((category) => ({
        label: category.categoryName || String(category.categoryId),
        value: category.categoryId,
      })),
    [categories],
  );

  const filterValues = useMemo<ProductFilterValues>(() => ({
    name: searchParams.get('name') || '',
    status: (searchParams.get('status') || undefined) as ProductStatus | undefined,
    categoryId: readCategoryIdParam(searchParams.get('categoryId')),
  }), [searchParams]);

  const applyFilters = useCallback((items: ProductView[], values: ProductFilterValues): ProductView[] => {
    const keyword = (values.name || '').trim().toLowerCase();
    return items.filter((item) => {
      const matchesKeyword = keyword ? getProductName(item).toLowerCase().includes(keyword) : true;
      const matchesStatus = values.status ? getProductStatus(item) === values.status : true;
      const matchesCategory = values.categoryId
        ? String(getProductCategoryId(item)) === String(values.categoryId)
        : true;
      return matchesKeyword && matchesStatus && matchesCategory;
    });
  }, []);

  const filteredData = useMemo(
    () => applyFilters(dataSource, filterValues),
    [applyFilters, dataSource, filterValues],
  );

  const loadProducts = useCallback(async () => {
    if (role === 'merchant' && !merchantId && !user?.userId) {
      setDataSource([]);
      setProductError(t('manager.product list.missingMerchantProfile', 'Merchant profile could not be found.'));
      return;
    }

    setLoading(true);
    setProductError('');
    try {
      const scope: ProductQuery = role === 'merchant'
        ? (merchantId ? { merchantId } : { userId: user.userId })
        : {};
      const items = await fetchProducts(scope);
      setDataSource(items || []);
    } catch (error) {
      const errorMessage = getApiErrorMessage(error, 'Products could not be loaded');
      setProductError(errorMessage);
      message.error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [merchantId, role, t, user?.userId]);

  const loadCategories = useCallback(async () => {
    setCategoryError('');
    try {
      const response = await apiClient.get<CategoryView[]>('/api/categories');
      setCategories(asArray<CategoryView>(response.data));
    } catch (error) {
      const errorMessage = getApiErrorMessage(error, 'Categories could not be loaded');
      setCategoryError(errorMessage);
      message.error(errorMessage);
    }
  }, []);

  useEffect(() => {
    void loadProducts();
    void loadCategories();
  }, [loadCategories, loadProducts]);

  useEffect(() => {
    form.setFieldsValue(filterValues);
  }, [filterValues, form]);

  const handleEdit = useCallback((record: ProductView) => {
    setEditingRecord(record);
    editForm.setFieldsValue({
      name: getProductName(record),
      categoryId: getProductCategoryId(record),
      description: record.description,
      price: Number(record.price || 0),
      stock: getProductStock(record),
      sales: Number(record.sales || 0),
      status: getProductStatus(record),
      imageUrl: getProductImageUrl(record),
    });
    setIsModalVisible(true);
  }, [editForm]);

  const closeModal = useCallback(() => {
    setIsModalVisible(false);
    setEditingRecord(null);
  }, []);

  const handleDelete = useCallback(async (record: ProductView) => {
    const productId = getProductId(record);
    if (productId === undefined) {
      message.error('Product could not be deleted because its id is missing');
      return;
    }

    try {
      await deleteProduct(productId);
      message.success('Product deleted');
      await loadProducts();
    } catch (error) {
      message.error(getApiErrorMessage(error, 'Product could not be deleted'));
    }
  }, [loadProducts]);

  const handleModalOk = useCallback(async () => {
    if (!editingRecord) return;
    const productId = getProductId(editingRecord);
    if (productId === undefined) {
      message.error('Product could not be updated because its id is missing');
      return;
    }

    try {
      const values = await editForm.validateFields();
      const merchantRecordId = Number(editingRecord.merchantId ?? merchantId);
      const editedValues: Partial<ProductView> = {
        name: values.name,
        categoryId: values.categoryId,
        description: values.description,
        price: values.price,
        stock: values.stock,
        sales: values.sales,
        status: values.status,
        imageUrl: values.imageUrl,
      };
      const nextValues: Partial<ProductView> = role === 'merchant'
        ? {
          ...editedValues,
          status: 'Pending',
          merchantId: Number.isFinite(merchantRecordId) ? merchantRecordId : editingRecord.merchantId,
        }
        : editedValues;
      await updateProduct(productId, mapProductViewToPayload(editingRecord, nextValues));
      message.success('Product updated');
      closeModal();
      await loadProducts();
    } catch (error) {
      message.error(getApiErrorMessage(error, 'Product could not be updated'));
    }
  }, [closeModal, editForm, editingRecord, loadProducts, merchantId, role]);

  const columns = useMemo<ProductColumns>(() => {
    const productColumns: ProductColumns = [
      {
        title: t('manager.product list.name'),
        dataIndex: 'name',
        key: 'name',
        width: 280,
        render: (_name: unknown, record: ProductView) => {
          const name = getProductName(record);
          return (
            <Space size={12}>
              <ProductThumb src={getProductImageUrl(record)} alt={name || 'Product'} size={48} />
              <Space direction="vertical" size={0}>
                <Typography.Text strong>{name || 'Unnamed product'}</Typography.Text>
                <Typography.Text type="secondary" style={{ maxWidth: 190 }} ellipsis>
                  {record.description || 'No description'}
                </Typography.Text>
              </Space>
            </Space>
          );
        },
      },
      {
        title: t('manager.product list.actions'),
        key: 'actions',
        width: role === 'admin' ? 160 : 88,
        render: (_: unknown, record: ProductView) => (
          <Space size="middle">
            <Button type="primary" onClick={() => handleEdit(record)}>
              {t('manager.product list.edit')}
            </Button>
            {role === 'admin' && (
              <Popconfirm
                title={t('manager.product list.confirm delete')}
                onConfirm={() => handleDelete(record)}
                okText={t('manager.product list.yes')}
                cancelText={t('manager.product list.no')}
              >
                <Button type="primary" danger disabled={getProductId(record) === undefined}>
                  {t('manager.product list.delete')}
                </Button>
              </Popconfirm>
            )}
          </Space>
        ),
      },
      {
        title: t('manager.product list.category'),
        dataIndex: 'category',
        key: 'category',
        width: 140,
        render: (_category: unknown, record: ProductView) => getProductCategoryName(record) || getProductCategoryId(record) || '-',
      },
      {
        title: t('manager.product add.price', 'Price'),
        dataIndex: 'price',
        key: 'price',
        width: 120,
        render: (value: ProductView['price']) => formatCurrency(Number(value || 0), i18n.language),
      },
      {
        title: t('manager.product list.stock'),
        dataIndex: 'stock',
        key: 'stock',
        width: 100,
        render: (_stock: unknown, record: ProductView) => getProductStock(record),
      },
      {
        title: t('product.sales', 'Sales'),
        dataIndex: 'sales',
        key: 'sales',
        width: 100,
        render: (value: ProductView['sales']) => Number(value || 0).toLocaleString(i18n.language),
      },
      {
        title: t('manager.product list.status'),
        dataIndex: 'status',
        key: 'status',
        width: 130,
        render: (_status: unknown, record: ProductView) => {
          const status = getProductStatus(record);
          return <Tag color={statusColor[status] || 'default'}>{status}</Tag>;
        },
      },
      {
        title: t('manager.product list.reviewProgress', 'Review progress'),
        key: 'reviewProgress',
        width: 180,
        render: (_: unknown, record: ProductView) => {
          const status = getProductStatus(record);
          return (
            <Space direction="vertical" size={0}>
              <Tooltip title={record.reviewNote || undefined}>
                <Typography.Text strong={status === 'Rejected'} type={status === 'Rejected' ? 'danger' : undefined}>
                  {getProgressText(record)}
                </Typography.Text>
              </Tooltip>
              {status !== 'Pending' && (
                <Typography.Text type="secondary">
                  Reviewed {formatDateTime(record.reviewedAt)}
                </Typography.Text>
              )}
            </Space>
          );
        },
      },
    ];

    if (role === 'admin') {
      productColumns.splice(3, 0, {
        title: t('manager.product list.shop', 'Shop'),
        dataIndex: 'shopName',
        key: 'shopName',
        width: 140,
        render: (shopName: ProductView['shopName']) => shopName || 'Unassigned',
      });
    }

    return productColumns;
  }, [handleDelete, handleEdit, i18n.language, role, t]);

  const handleFinish = useCallback((values: ProductFilterValues) => {
    const nextParams = new URLSearchParams();
    if (values.name?.trim()) nextParams.set('name', values.name.trim());
    if (values.status) nextParams.set('status', values.status);
    if (values.categoryId) nextParams.set('categoryId', String(values.categoryId));
    setSearchParams(nextParams);
  }, [setSearchParams]);

  const handleResetFilters = useCallback(() => {
    form.resetFields();
    setSearchParams({});
  }, [form, setSearchParams]);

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
      actions={null}
    >
      {(productError || categoryError) && (
        <Alert
          type="error"
          showIcon
          style={{ marginBottom: 20 }}
          message={productError || categoryError}
        />
      )}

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
            onClick={handleResetFilters}
            style={{ marginLeft: 10 }}
          >
            {t('manager.product list.remove')}
          </Button>
        </Form.Item>
      </Form>

      <Table<ProductView>
        loading={loading}
        dataSource={filteredData}
        columns={columns}
        rowKey={(record) => String(getProductId(record) ?? getProductName(record))}
        scroll={{ x: 1350 }}
        pagination={{ pageSize: 8 }}
        locale={{ emptyText: <Empty description={emptyDescription} /> }}
      />

      <Modal
        title={t('manager.product list.edit product')}
        open={isModalVisible}
        onOk={handleModalOk}
        onCancel={closeModal}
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
