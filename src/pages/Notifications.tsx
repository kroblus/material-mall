import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Button,
  Chip,
  Container,
  Divider,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import ArchiveOutlinedIcon from '@mui/icons-material/ArchiveOutlined';
import DoneOutlinedIcon from '@mui/icons-material/DoneOutlined';
import RefreshOutlinedIcon from '@mui/icons-material/RefreshOutlined';
import { useTranslation } from 'react-i18next';
import { archiveNotification, fetchNotifications, markNotificationRead } from '../api/notifications';
import type { ApiId } from '../api/commerce';
import type { Notification } from '../api/engagement';
import Nav from './Nav';
import PageShell from '../components/ui/PageShell';

type NotificationAction = (notificationId: ApiId) => Promise<Notification>;

interface ApiError {
  response?: {
    data?: {
      message?: string;
    } | string;
  };
}

const getErrorMessage = (error: unknown, fallback: string) => {
  const data = (error as ApiError).response?.data;
  if (typeof data === 'string') return data;
  return data?.message || fallback;
};

const formatNotificationDate = (value: string | undefined, language: string) => {
  if (!value) return '-';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '-' : date.toLocaleString(language);
};

const Notifications = () => {
  const { t, i18n } = useTranslation();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [updatingId, setUpdatingId] = useState<ApiId | null>(null);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setNotifications(await fetchNotifications());
    } catch (loadError) {
      setError(getErrorMessage(loadError, t('notifications.loadError')));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const unreadCount = useMemo(
    () => notifications.filter((notification) => !notification.readAt).length,
    [notifications],
  );

  const updateNotification = async (
    notificationId: ApiId | undefined,
    action: NotificationAction,
  ) => {
    if (notificationId === undefined) return;
    setUpdatingId(notificationId);
    setError('');
    try {
      await action(notificationId);
      await loadNotifications();
    } catch (updateError) {
      setError(getErrorMessage(updateError, t('notifications.updateError')));
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <PageShell>
      <Nav setProducts={undefined} />
      <Container maxWidth="md" sx={{ py: 5 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={2} sx={{ mb: 3 }}>
          <div>
            <Typography variant="overline" color="primary.main">{t('notifications.eyebrow')}</Typography>
            <Typography component="h1" variant="h3">{t('notifications.title')}</Typography>
            <Typography color="text.secondary">{t('notifications.unreadCount', { count: unreadCount })}</Typography>
          </div>
          <Button startIcon={<RefreshOutlinedIcon />} onClick={loadNotifications} disabled={loading}>
            {t('notifications.refresh')}
          </Button>
        </Stack>
        {error ? <Alert severity="warning" sx={{ mb: 2 }}>{error}</Alert> : null}
        <Paper variant="outlined">
          {notifications.length === 0 ? (
            <Typography color="text.secondary" sx={{ p: 3 }}>
              {loading ? t('notifications.loading') : t('notifications.empty')}
            </Typography>
          ) : notifications.map((notification, index) => (
            <React.Fragment key={notification.notificationId ?? index}>
              {index > 0 ? <Divider /> : null}
              <Stack spacing={1.2} sx={{ p: 2.5, bgcolor: notification.readAt ? 'transparent' : 'action.hover' }}>
                <Stack direction="row" spacing={1} alignItems="center">
                  <Chip size="small" label={notification.type} />
                  {!notification.readAt ? <Chip size="small" color="primary" label={t('notifications.unread')} /> : null}
                </Stack>
                <Typography variant="h6">{notification.title}</Typography>
                <Typography color="text.secondary">{notification.message}</Typography>
                <Typography variant="caption" color="text.secondary">
                  {formatNotificationDate(notification.createdAt, i18n.language)}
                </Typography>
                <Stack direction="row" spacing={1}>
                  {!notification.readAt ? (
                    <Button
                      size="small"
                      startIcon={<DoneOutlinedIcon />}
                      onClick={() => updateNotification(notification.notificationId, markNotificationRead)}
                      disabled={updatingId === notification.notificationId}
                    >
                      {t('notifications.markRead')}
                    </Button>
                  ) : null}
                  <Button
                    size="small"
                    startIcon={<ArchiveOutlinedIcon />}
                    onClick={() => updateNotification(notification.notificationId, archiveNotification)}
                    disabled={updatingId === notification.notificationId}
                  >
                    {t('notifications.archive')}
                  </Button>
                </Stack>
              </Stack>
            </React.Fragment>
          ))}
        </Paper>
      </Container>
    </PageShell>
  );
};

export default Notifications;
