import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Key } from 'react';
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
  Typography,
  message,
} from 'antd';
import type { TableProps } from 'antd';
import { useTranslation } from 'react-i18next';
import type { ApiId } from '../../api/commerce';
import type { ProductStatus, ProductView } from '../../api/catalog';
import { getApiErrorMessage } from '../../api/errors';
import {
  deleteProduct,
  fetchProducts,
  mapProductViewToPayload,
  updateProduct,
} from '../../api/products';
import AdminSurface from '../../components/ui/AdminSurface';
import ProductThumb from '../../components/ui/ProductThumb';
import { formatCurrency } from '../../shared/lib/formatCurrency';

interface RejectFormValues {
  reviewNote: string;
}

type ProductReviewColumns = NonNullable<TableProps<ProductView>['columns']>;

const formatDateTime = (value?: string | null): string => {
  if (!value) return '-';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '-' : date.toLocaleString();
};

const getProductId = (record: ProductView): ApiId | undefined => record.id ?? record.productId;

const getProductKey = (record: ProductView): string => String(
  getProductId(record) ?? record.productName ?? record.name ?? 'product',
);

const getProductName = (record: ProductView): string => record.name || record.productName || '';

const getProductImageUrl = (record: ProductView): string | undefined => record.imageUrl || record.productImageUrl;

const getProductCategory = (record: ProductView): string => {
  if (typeof record.category === 'string') return record.category;
  if (record.categoryId !== undefined) return String(record.categoryId);
  if (record.category !== undefined && record.category !== null) return String(record.category);
  return '-';
};

const getProductStock = (record: ProductView): number => Number(record.stock ?? record.stockQuantity ?? 0);

const getProductStatus = (record: ProductView): ProductStatus => record.status || record.productStatus || 'Pending';

export default function ProductReview() {
  const [products, setProducts] = useState<ProductView[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [rejectingRecord, setRejectingRecord] = useState<ProductView | null>(null);
  const [selectedRowKeys, setSelectedRowKeys] = useState<string[]>([]);
  const [batchRejectOpen, setBatchRejectOpen] = useState(false);
  const [batchLoading, setBatchLoading] = useState(false);
  const [rejectForm] = Form.useForm<RejectFormValues>();
  const [batchRejectForm] = Form.useForm<RejectFormValues>();
  const { t, i18n } = useTranslation();

  const selectedProducts = useMemo(() => {
    const selected = new Set(selectedRowKeys);
    return products.filter((product) => selected.has(getProductKey(product)) && getProductId(product) !== undefined);
  }, [products, selectedRowKeys]);

  const loadPending = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const items = await fetchProducts({ status: 'Pending' });
      setProducts(items || []);
      setSelectedRowKeys([]);
    } catch (error) {
      const errorMessage = getApiErrorMessage(error, 'Pending products could not be loaded');
      setLoadError(errorMessage);
      message.error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPending();
  }, [loadPending]);

  const approveProduct = async (record: ProductView) => {
    const productId = getProductId(record);
    if (productId === undefined) {
      message.error('Product ID is missing');
      return;
    }
    await updateProduct(productId, mapProductViewToPayload(record, { status: 'Approved', reviewNote: null }));
  };

  const rejectProduct = async (record: ProductView, reviewNote: string) => {
    const productId = getProductId(record);
    if (productId === undefined) {
      message.error('Product ID is missing');
      return;
    }
    await updateProduct(productId, mapProductViewToPayload(record, {
      status: 'Rejected',
      reviewNote,
    }));
  };

  const handleAllow = async (record: ProductView) => {
    try {
      await approveProduct(record);
      message.success('Product approved');
      await loadPending();
    } catch (error) {
      message.error(getApiErrorMessage(error, 'Product could not be approved'));
    }
  };

  const handleReject = (record: ProductView) => {
    setRejectingRecord(record);
    rejectForm.resetFields();
  };

  const handleRejectConfirm = async () => {
    if (!rejectingRecord) return;
    const values = await rejectForm.validateFields();
    try {
      await rejectProduct(rejectingRecord, values.reviewNote);
      message.success('Product rejected');
      setRejectingRecord(null);
      await loadPending();
    } catch (error) {
      message.error(getApiErrorMessage(error, 'Product could not be rejected'));
    }
  };

  const handleBatchApprove = async () => {
    if (selectedProducts.length === 0) return;
    setBatchLoading(true);
    try {
      await Promise.all(selectedProducts.map(approveProduct));
      message.success(`${selectedProducts.length} products approved`);
      await loadPending();
    } catch (error) {
      message.error(getApiErrorMessage(error, 'Products could not be approved'));
    } finally {
      setBatchLoading(false);
    }
  };

  const handleBatchRejectConfirm = async () => {
    const values = await batchRejectForm.validateFields();
    setBatchLoading(true);
    try {
      await Promise.all(selectedProducts.map((product) => rejectProduct(product, values.reviewNote)));
      message.success(`${selectedProducts.length} products rejected`);
      setBatchRejectOpen(false);
      await loadPending();
    } catch (error) {
      message.error(getApiErrorMessage(error, 'Products could not be rejected'));
    } finally {
      setBatchLoading(false);
    }
  };

  const handleDelete = async (record: ProductView) => {
    const productId = getProductId(record);
    if (productId === undefined) {
      message.error('Product ID is missing');
      return;
    }

    try {
      await deleteProduct(productId);
      message.success('Product deleted');
      await loadPending();
    } catch (error) {
      message.error(getApiErrorMessage(error, 'Product could not be deleted'));
    }
  };

  const reviewActionColumn: ProductReviewColumns[number] = {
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
          disabled={getProductId(record) === undefined}
        >
          <Button ghost type="primary" disabled={getProductId(record) === undefined}>
            {t('manager.product check.allow')}
          </Button>
        </Popconfirm>
        <Button onClick={() => handleReject(record)} disabled={getProductId(record) === undefined}>
          {t('manager.product check.not allowed')}
        </Button>
        <Popconfirm
          title="Delete this product?"
          description="This removes the product instead of sending it back for revision."
          onConfirm={() => handleDelete(record)}
          okText="Delete"
          cancelText="Cancel"
          disabled={getProductId(record) === undefined}
        >
          <Button danger disabled={getProductId(record) === undefined}>
            {t('manager.product list.delete', 'Delete')}
          </Button>
        </Popconfirm>
      </Space>
    ),
  };

  const columns: ProductReviewColumns = [
    {
      title: t('manager.product check.name'),
      key: 'name',
      width: 320,
      render: (_, record) => {
        const name = getProductName(record);
        return (
          <Space size={12}>
            <ProductThumb src={getProductImageUrl(record)} alt={name || 'Product'} size={52} />
            <Space direction="vertical" size={0}>
              <Typography.Text strong>{name || 'Unnamed product'}</Typography.Text>
              <Typography.Text type="secondary" style={{ maxWidth: 220 }} ellipsis>
                {record.description || 'No description'}
              </Typography.Text>
            </Space>
          </Space>
        );
      },
    },
    reviewActionColumn,
    {
      title: t('manager.product check.category'),
      key: 'category',
      width: 150,
      render: (_, record) => getProductCategory(record),
    },
    {
      title: t('manager.product list.shop', 'Shop'),
      dataIndex: 'shopName',
      key: 'shopName',
      width: 140,
      render: (shopName: ProductView['shopName']) => shopName || 'Unassigned',
    },
    {
      title: t('manager.product add.price', 'Price'),
      dataIndex: 'price',
      key: 'price',
      width: 120,
      render: (value: ProductView['price']) => formatCurrency(Number(value || 0), i18n.language),
    },
    {
      title: t('manager.product check.stock'),
      key: 'stock',
      width: 100,
      render: (_, record) => getProductStock(record),
    },
    {
      title: t('manager.product list.submittedAt', 'Submitted at'),
      dataIndex: 'submittedAt',
      key: 'submittedAt',
      width: 170,
      render: (value: ProductView['submittedAt']) => formatDateTime(value),
    },
    {
      title: t('manager.product check.status'),
      key: 'status',
      width: 110,
      render: (_, record) => <Tag color="gold">{getProductStatus(record)}</Tag>,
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
      {loadError && (
        <Alert
          type="error"
          showIcon
          style={{ marginBottom: 16 }}
          message={loadError}
        />
      )}

      <Table<ProductView>
        loading={loading}
        columns={columns}
        dataSource={products}
        rowKey={getProductKey}
        rowSelection={{
          selectedRowKeys,
          onChange: (keys: Key[]) => setSelectedRowKeys(keys.map(String)),
          getCheckboxProps: (record) => ({ disabled: getProductId(record) === undefined }),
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
        <Form<RejectFormValues> form={rejectForm} layout="vertical">
          <Form.Item label="Product">
            <Input value={rejectingRecord ? getProductName(rejectingRecord) : ''} disabled />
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
        <Form<RejectFormValues> form={batchRejectForm} layout="vertical">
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
}
