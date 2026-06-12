import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Button, Alert, Empty, Table, Tag, message } from 'antd';
import type { TableProps } from 'antd';
import { ReloadOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { fetchInventoryAlerts } from '../../api/inventory';
import type { ProductPayload } from '../../api/catalog';
import { getApiErrorMessage } from '../../api/errors';
import AdminSurface from '../../components/ui/AdminSurface';

type InventoryAlertColumns = NonNullable<TableProps<ProductPayload>['columns']>;

const productAlertKey = (record: ProductPayload): string => (
  String(record.productId ?? record.productName ?? `${record.merchant ?? 'merchant'}-${record.category ?? 'category'}`)
);

const InventoryAlerts = () => {
  const { t } = useTranslation();
  const [alerts, setAlerts] = useState<ProductPayload[]>([]);
  const [loading, setLoading] = useState(false);
  const [alertError, setAlertError] = useState('');

  const loadAlerts = useCallback(async () => {
    setLoading(true);
    setAlertError('');
    try {
      setAlerts(await fetchInventoryAlerts());
    } catch (error) {
      const errorMessage = getApiErrorMessage(
        error,
        t('manager.inventoryAlerts.loadError', 'Inventory alerts could not be loaded'),
      );
      setAlertError(errorMessage);
      message.error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void loadAlerts();
  }, [loadAlerts]);

  const columns = useMemo<InventoryAlertColumns>(() => [
    { title: t('manager.inventoryAlerts.product', 'Product'), dataIndex: 'productName' },
    {
      title: t('manager.inventoryAlerts.available', 'Available'),
      dataIndex: 'stockQuantity',
      render: (stock: ProductPayload['stockQuantity']) => <Tag color="red">{stock ?? 0}</Tag>,
    },
    { title: t('manager.inventoryAlerts.threshold', 'Alert threshold'), dataIndex: 'lowStockThreshold' },
    {
      title: t('manager.inventoryAlerts.status', 'Status'),
      dataIndex: 'productStatus',
      render: (status: ProductPayload['productStatus']) => (
        t(`manager.inventoryAlerts.productStatuses.${status || 'Pending'}`, status || 'Pending')
      ),
    },
  ], [t]);

  return (
    <AdminSurface
      eyebrow={t('manager.inventoryAlerts.eyebrow', 'Inventory')}
      title={t('manager.inventoryAlerts.title', 'Low stock alerts')}
      subtitle={t(
        'manager.inventoryAlerts.subtitle',
        'Products appear here when available inventory drops below the configured threshold.',
      )}
      actions={<Button icon={<ReloadOutlined />} onClick={loadAlerts}>{t('manager.inventoryAlerts.refresh', 'Refresh')}</Button>}
    >
      {alertError && (
        <Alert
          type="error"
          showIcon
          style={{ marginBottom: 16 }}
          message={alertError}
        />
      )}

      <Table<ProductPayload>
        loading={loading}
        rowKey={productAlertKey}
        dataSource={alerts}
        locale={{ emptyText: <Empty description={t('manager.inventoryAlerts.empty', 'No low stock products.')} /> }}
        columns={columns}
      />
    </AdminSurface>
  );
};

export default InventoryAlerts;
