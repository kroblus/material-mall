import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AimOutlined,
  EnvironmentOutlined,
  PauseCircleOutlined,
  PlayCircleOutlined,
  ReloadOutlined,
  SyncOutlined,
} from '@ant-design/icons';
import { Alert, Button, Empty, Segmented, Select, Space, Spin, Switch, Tag, Tooltip, Typography, message } from 'antd';
import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import {
  fetchDeliveryPackages,
  fetchDeliveryPersonByUser,
  reportDeliveryLocation,
  retryDeliveryAssignment,
  updateDeliveryPackageStatus,
  updateDeliveryTracking,
} from '../../api/deliveries';
import type {
  ApiId,
  DeliveryLocationRequest,
  DeliveryPackage,
  DeliveryPerson,
  DeliveryStatus,
  DeliveryTracking,
  DeliveryTrackingMode,
} from '../../api/commerce';
import { getApiErrorMessage } from '../../api/errors';
import type { SessionUser, UserRole } from '../../api/session';
import DeliveryTrackingMap from '../../components/delivery/DeliveryTrackingMap';
import AdminSurface from '../../components/ui/AdminSurface';
import useDeliveryTracking from '../../hooks/useDeliveryTracking';
import './DeliveryManagement.css';

const { Text, Title } = Typography;

const STATUS_META: Record<string, { color: string }> = {
  Preparing: { color: 'gold' },
  ReadyForPickup: { color: 'cyan' },
  PickedUp: { color: 'blue' },
  InTransit: { color: 'geekblue' },
  Delivered: { color: 'green' },
  Cancelled: { color: 'red' },
};

const NEXT_STATUS: Partial<Record<string, DeliveryStatus>> = {
  Preparing: 'ReadyForPickup',
  ReadyForPickup: 'PickedUp',
  PickedUp: 'InTransit',
  InTransit: 'Delivered',
};

const DEMO_ROUTE: Array<[number, number]> = [
  [31.23039, 121.4737],
  [31.23118, 121.47509],
  [31.23212, 121.4771],
  [31.23162, 121.47936],
  [31.23054, 121.48104],
  [31.22924, 121.48222],
  [31.22794, 121.48147],
  [31.22687, 121.47975],
  [31.22599, 121.47783],
  [31.22536, 121.47591],
  [31.22481, 121.47415],
];

interface DeliveryManagementState {
  user: {
    role: UserRole | '';
    user: SessionUser;
  };
}

interface DeliveryTrackingHookResult {
  tracking: DeliveryTracking | null;
  loading: boolean;
  error: unknown;
  refresh: () => Promise<DeliveryTracking | null>;
}

const formatDateTime = (value: string | undefined, language: string): string => {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return new Intl.DateTimeFormat(language || undefined, {
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
};

const statusMeta = (status?: DeliveryStatus) => STATUS_META[status || 'Preparing'] || STATUS_META.Preparing;

const packageId = (item: DeliveryPackage): ApiId | undefined => item.deliveryPackageId;

const DeliveryManagement = () => {
  const { t, i18n } = useTranslation();
  const { role, user } = useSelector((state: DeliveryManagementState) => state.user);
  const [deliveryPerson, setDeliveryPerson] = useState<DeliveryPerson | null>(null);
  const [deliveryPersonId, setDeliveryPersonId] = useState<ApiId | null>(user?.deliveryPersonId ?? null);
  const [packages, setPackages] = useState<DeliveryPackage[]>([]);
  const [selectedPackageId, setSelectedPackageId] = useState<ApiId | null>(null);
  const [statusFilter, setStatusFilter] = useState<DeliveryStatus | undefined>();
  const [loading, setLoading] = useState(false);
  const [updatingId, setUpdatingId] = useState<ApiId | null>(null);
  const [trackingSaving, setTrackingSaving] = useState(false);
  const [demoRunning, setDemoRunning] = useState(true);
  const [locationError, setLocationError] = useState('');
  const [deliveryError, setDeliveryError] = useState('');
  const lastLocationReportAt = useRef(0);
  const demoIndex = useRef(0);

  const selectedPackage = useMemo(
    () => packages.find((item) => String(item.deliveryPackageId) === String(selectedPackageId)) || null,
    [packages, selectedPackageId],
  );

  const statusOptions = useMemo(
    () => Object.entries(STATUS_META).map(([value]) => ({
      value,
      label: t(`manager.delivery.statuses.${value}`),
    })),
    [t],
  );

  const statusLabel = useCallback(
    (status?: DeliveryStatus) => t(`manager.delivery.statuses.${status || 'Preparing'}`),
    [t],
  );

  const { tracking, loading: trackingLoading, error: trackingError, refresh: refreshTracking } = useDeliveryTracking(
    selectedPackageId,
    { interval: 8000 },
  ) as DeliveryTrackingHookResult;

  const loadDeliveryPerson = useCallback(async (): Promise<ApiId | null> => {
    if (role !== 'deliveryman' || !user?.userId) return deliveryPersonId;
    const nextDeliveryPerson = await fetchDeliveryPersonByUser(user.userId);
    setDeliveryPerson(nextDeliveryPerson);
    setDeliveryPersonId(nextDeliveryPerson.deliveryPersonId ?? null);
    return nextDeliveryPerson.deliveryPersonId ?? null;
  }, [deliveryPersonId, role, user?.userId]);

  const loadPackages = useCallback(async () => {
    setLoading(true);
    setDeliveryError('');
    try {
      const currentDeliveryPersonId = await loadDeliveryPerson();
      const params = {
        ...(role === 'deliveryman' && currentDeliveryPersonId ? { deliveryPersonId: currentDeliveryPersonId } : {}),
        ...(statusFilter ? { status: statusFilter } : {}),
      };
      const items = await fetchDeliveryPackages(params);
      setPackages(items);
      setSelectedPackageId((currentId) => (
        items.some((item) => String(item.deliveryPackageId) === String(currentId))
          ? currentId
          : items[0]?.deliveryPackageId ?? null
      ));
    } catch (error) {
      const errorMessage = getApiErrorMessage(error, t('manager.delivery.loadError'));
      setDeliveryError(errorMessage);
      message.error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [loadDeliveryPerson, role, statusFilter, t]);

  useEffect(() => {
    void loadPackages();
  }, [loadPackages]);

  const submitLocation = useCallback(async (
    { latitude, longitude, accuracyMeters, source }: DeliveryLocationRequest,
    force = false,
  ) => {
    if (!deliveryPersonId) return;
    const now = Date.now();
    if (!force && now - lastLocationReportAt.current < 5000) return;
    lastLocationReportAt.current = now;
    try {
      await reportDeliveryLocation(deliveryPersonId, { latitude, longitude, accuracyMeters, source });
      setLocationError('');
      void refreshTracking();
    } catch (error) {
      setLocationError(getApiErrorMessage(error, t('manager.delivery.shareLocationError')));
    }
  }, [deliveryPersonId, refreshTracking, t]);

  useEffect(() => {
    if (role !== 'deliveryman'
      || !deliveryPerson?.trackingEnabled
      || deliveryPerson.trackingMode !== 'Gps') return undefined;
    if (!navigator.geolocation) {
      setLocationError(t('manager.delivery.gpsUnavailable'));
      return undefined;
    }

    const watchId = navigator.geolocation.watchPosition(
      ({ coords }) => {
        void submitLocation({
          latitude: coords.latitude,
          longitude: coords.longitude,
          accuracyMeters: coords.accuracy,
          source: 'Gps',
        });
      },
      (error) => setLocationError(error.message || t('manager.delivery.gpsPermissionRequired')),
      { enableHighAccuracy: true, maximumAge: 3000, timeout: 10000 },
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, [deliveryPerson?.trackingEnabled, deliveryPerson?.trackingMode, role, submitLocation, t]);

  useEffect(() => {
    if (role !== 'deliveryman'
      || !deliveryPerson?.trackingEnabled
      || deliveryPerson.trackingMode !== 'Demo'
      || !demoRunning) return undefined;

    const reportDemoLocation = () => {
      const [latitude, longitude] = DEMO_ROUTE[demoIndex.current % DEMO_ROUTE.length];
      demoIndex.current += 1;
      void submitLocation({ latitude, longitude, accuracyMeters: 8, source: 'Demo' }, true);
    };
    reportDemoLocation();
    const timer = window.setInterval(reportDemoLocation, 5000);
    return () => window.clearInterval(timer);
  }, [deliveryPerson?.trackingEnabled, deliveryPerson?.trackingMode, demoRunning, role, submitLocation]);

  const handleTrackingChange = useCallback(async (
    enabled: boolean,
    mode: DeliveryTrackingMode = deliveryPerson?.trackingMode || 'Gps',
  ) => {
    if (!deliveryPersonId) return;
    setTrackingSaving(true);
    try {
      const nextDeliveryPerson = await updateDeliveryTracking(deliveryPersonId, enabled, mode);
      setDeliveryPerson(nextDeliveryPerson);
      setLocationError('');
      if (!enabled) setDemoRunning(false);
      if (enabled && mode === 'Demo') setDemoRunning(true);
    } catch (error) {
      message.error(getApiErrorMessage(error, t('manager.delivery.trackingUpdateError')));
    } finally {
      setTrackingSaving(false);
    }
  }, [deliveryPerson?.trackingMode, deliveryPersonId, t]);

  const handleModeChange = useCallback((mode: DeliveryTrackingMode) => {
    void handleTrackingChange(Boolean(deliveryPerson?.trackingEnabled), mode);
  }, [deliveryPerson?.trackingEnabled, handleTrackingChange]);

  const handleResetDemo = useCallback(() => {
    demoIndex.current = 0;
    setDemoRunning(true);
    const [latitude, longitude] = DEMO_ROUTE[0];
    void submitLocation({ latitude, longitude, accuracyMeters: 8, source: 'Demo' }, true);
  }, [submitLocation]);

  const handleStatusChange = useCallback(async (record: DeliveryPackage, status: DeliveryStatus) => {
    const currentPackageId = packageId(record);
    if (currentPackageId === undefined) {
      message.error(t('manager.delivery.statusUpdateError'));
      return;
    }

    setUpdatingId(currentPackageId);
    try {
      await updateDeliveryPackageStatus(
        currentPackageId,
        status,
        role === 'deliveryman' ? deliveryPersonId ?? undefined : undefined,
      );
      message.success(t('manager.delivery.statusUpdated'));
      await loadPackages();
    } catch (error) {
      message.error(getApiErrorMessage(error, t('manager.delivery.statusUpdateError')));
    } finally {
      setUpdatingId(null);
    }
  }, [deliveryPersonId, loadPackages, role, t]);

  const handleRetryAssignment = useCallback(async (record: DeliveryPackage) => {
    const currentPackageId = packageId(record);
    if (currentPackageId === undefined) {
      message.error(t('manager.delivery.assignmentRetryError'));
      return;
    }

    setUpdatingId(currentPackageId);
    try {
      await retryDeliveryAssignment(currentPackageId);
      message.success(t('manager.delivery.assignmentRetried'));
      await loadPackages();
    } catch (error) {
      message.error(getApiErrorMessage(error, t('manager.delivery.assignmentRetryError')));
    } finally {
      setUpdatingId(null);
    }
  }, [loadPackages, t]);

  const nextStatus = selectedPackage?.status ? NEXT_STATUS[selectedPackage.status] : undefined;

  return (
    <AdminSurface
      eyebrow={t('manager.delivery.title')}
      title={role === 'deliveryman' ? t('manager.delivery.myDeliveries') : t('manager.delivery.operations')}
      subtitle={role === 'deliveryman'
        ? t('manager.delivery.driverSubtitle')
        : t('manager.delivery.adminSubtitle')}
      actions={(
        <Space wrap>
          <Select
            allowClear
            placeholder={t('manager.delivery.anyStatus')}
            value={statusFilter}
            options={statusOptions}
            style={{ width: 180 }}
            onChange={setStatusFilter}
          />
          <Tooltip title={t('manager.delivery.refreshDeliveries')}>
            <Button icon={<ReloadOutlined />} onClick={loadPackages}>{t('manager.delivery.refresh')}</Button>
          </Tooltip>
        </Space>
      )}
    >
      {deliveryError ? <Alert type="error" showIcon message={deliveryError} className="delivery-location-alert" /> : null}

      {role === 'deliveryman' ? (
        <section className="delivery-sharing-bar">
          <div className="delivery-sharing-state">
            <span className="delivery-sharing-icon"><AimOutlined /></span>
            <div>
              <Text strong>{t('manager.delivery.shareLiveLocation')}</Text>
              <Text type="secondary">
                {deliveryPerson?.trackingEnabled
                  ? t('manager.delivery.customerRouteVisible')
                  : t('manager.delivery.locationPaused')}
              </Text>
            </div>
          </div>
          <Space wrap>
            <Segmented
              value={deliveryPerson?.trackingMode || 'Gps'}
              options={[
                { label: t('manager.delivery.gps'), value: 'Gps' },
                { label: t('manager.delivery.demoRoute'), value: 'Demo' },
              ]}
              onChange={(mode) => handleModeChange(String(mode))}
              disabled={trackingSaving}
            />
            {deliveryPerson?.trackingMode === 'Demo' ? (
              <>
                <Tooltip title={demoRunning ? t('manager.delivery.pauseDemoRoute') : t('manager.delivery.resumeDemoRoute')}>
                  <Button
                    icon={demoRunning ? <PauseCircleOutlined /> : <PlayCircleOutlined />}
                    onClick={() => setDemoRunning((current) => !current)}
                    disabled={!deliveryPerson?.trackingEnabled}
                  />
                </Tooltip>
                <Tooltip title={t('manager.delivery.resetDemoRoute')}>
                  <Button icon={<SyncOutlined />} onClick={handleResetDemo} disabled={!deliveryPerson?.trackingEnabled} />
                </Tooltip>
              </>
            ) : null}
            <Switch
              checked={Boolean(deliveryPerson?.trackingEnabled)}
              loading={trackingSaving}
              onChange={(checked) => void handleTrackingChange(checked)}
              checkedChildren={t('manager.delivery.on')}
              unCheckedChildren={t('manager.delivery.off')}
            />
          </Space>
        </section>
      ) : null}

      {locationError ? <Alert type="warning" showIcon message={locationError} className="delivery-location-alert" /> : null}
      {trackingError ? <Alert type="warning" showIcon message={t('manager.delivery.trackingRefreshError')} className="delivery-location-alert" /> : null}

      <div className="delivery-workspace">
        <section className="delivery-task-panel" aria-label={t('manager.delivery.taskQueueAria')}>
          <div className="delivery-panel-heading">
            <div>
              <Title level={4}>{t('manager.delivery.taskQueue')}</Title>
              <Text type="secondary">{t('manager.delivery.packageCount', { count: packages.length })}</Text>
            </div>
            {loading ? <Spin size="small" /> : null}
          </div>
          <div className="delivery-task-list">
            {packages.length > 0 ? packages.map((item) => {
              const meta = statusMeta(item.status);
              const selected = String(item.deliveryPackageId) === String(selectedPackageId);
              return (
                <button
                  type="button"
                  key={String(item.deliveryPackageId)}
                  className={`delivery-task-row${selected ? ' is-selected' : ''}`}
                  onClick={() => setSelectedPackageId(item.deliveryPackageId ?? null)}
                >
                  <span className="delivery-task-row-top">
                    <strong>{t('manager.delivery.packageNumber', { id: item.deliveryPackageId })}</strong>
                    <Tag color={meta.color}>{statusLabel(item.status)}</Tag>
                  </span>
                  <span>{item.shopName || t('manager.delivery.unassignedShop')} - {t('manager.delivery.orderNumber', { id: item.orderId })}</span>
                  <small><EnvironmentOutlined /> {item.shippingAddress || t('manager.delivery.noShippingAddress')}</small>
                  <small>{(item.items || []).map((orderItem) => `${orderItem.name} x ${orderItem.quantity}`).join(', ') || t('manager.delivery.noItems')}</small>
                  <small>{t('manager.delivery.updatedAt', { time: formatDateTime(item.updatedAt, i18n.language) })}</small>
                </button>
              );
            }) : (
              <Empty description={t('manager.delivery.emptyPackages')} image={Empty.PRESENTED_IMAGE_SIMPLE} />
            )}
          </div>
        </section>

        <section className="delivery-detail-panel" aria-label={t('manager.delivery.selectedTaskAria')}>
          {selectedPackage ? (
            <>
              <div className="delivery-selected-heading">
                <div>
                  <Text type="secondary">{selectedPackage.shopName || t('manager.delivery.merchantPackage')}</Text>
                  <Title level={3}>{t('manager.delivery.packageNumber', { id: selectedPackage.deliveryPackageId })}</Title>
                  <Text>{selectedPackage.userName || t('manager.delivery.customer')} - {selectedPackage.shippingAddress || t('manager.delivery.noShippingAddress')}</Text>
                </div>
                <Tag color={statusMeta(selectedPackage.status).color}>
                  {statusLabel(selectedPackage.status)}
                </Tag>
              </div>

              <DeliveryTrackingMap tracking={tracking} loading={trackingLoading} height={360} />

              <div className="delivery-detail-grid">
                <section>
                  <Title level={5}>{t('manager.delivery.packageTimeline')}</Title>
                  <div className="delivery-timeline">
                    {(selectedPackage.events || []).map((event) => (
                      <div key={event.deliveryEventId} className="delivery-timeline-row">
                        <span className="delivery-timeline-dot" />
                        <div>
                          <Text strong>{statusLabel(event.status)}</Text>
                          <Text type="secondary">{formatDateTime(event.createdAt, i18n.language)} - {event.note}</Text>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
                <section>
                  <Title level={5}>{t('manager.delivery.taskControls')}</Title>
                  <Text type="secondary">
                    {t('manager.delivery.courierLabel')}: {selectedPackage.deliveryPersonName || t('manager.delivery.waitingAssignment')}
                    {selectedPackage.deliveryPersonPhone ? ` - ${selectedPackage.deliveryPersonPhone}` : ''}
                  </Text>
                  <div className="delivery-actions">
                    {role === 'deliveryman' ? (
                      nextStatus ? (
                        <Button
                          type="primary"
                          size="large"
                          loading={String(updatingId) === String(selectedPackage.deliveryPackageId)}
                          onClick={() => void handleStatusChange(selectedPackage, nextStatus)}
                        >
                          {t(`manager.delivery.nextActions.${nextStatus}`)}
                        </Button>
                      ) : (
                        <Tag color={selectedPackage.status === 'Delivered' ? 'green' : 'red'}>
                          {selectedPackage.status === 'Delivered'
                            ? t('manager.delivery.deliveryComplete')
                            : t('manager.delivery.noFurtherAction')}
                        </Tag>
                      )
                    ) : (
                      <Space wrap>
                        <Select
                          value={selectedPackage.status}
                          options={statusOptions}
                          style={{ width: 180 }}
                          loading={String(updatingId) === String(selectedPackage.deliveryPackageId)}
                          onChange={(status) => void handleStatusChange(selectedPackage, status)}
                        />
                        {!selectedPackage.deliveryPersonId ? (
                          <Button
                            loading={String(updatingId) === String(selectedPackage.deliveryPackageId)}
                            onClick={() => void handleRetryAssignment(selectedPackage)}
                          >
                            {t('manager.delivery.retryAssignment')}
                          </Button>
                        ) : null}
                      </Space>
                    )}
                  </div>
                </section>
              </div>
            </>
          ) : (
            <Empty description={t('manager.delivery.selectPackage')} />
          )}
        </section>
      </div>
    </AdminSurface>
  );
};

export default DeliveryManagement;
