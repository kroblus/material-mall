const PENDING_STATUSES = new Set(['PREPARING', 'PENDING']);

export const isPendingWechatPayment = (status: unknown): boolean => (
  PENDING_STATUSES.has(String(status || '').toUpperCase())
);

export const isPaidWechatPayment = (status: unknown): boolean => (
  String(status || '').toUpperCase() === 'PAID'
);

export const getWechatPaymentRemainingSeconds = (
  expiresAt: string | null | undefined,
  now = Date.now(),
): number => {
  const expiresAtMs = new Date(expiresAt || '').getTime();
  if (!Number.isFinite(expiresAtMs)) return 0;
  return Math.max(0, Math.ceil((expiresAtMs - now) / 1000));
};

export const formatWechatPaymentCountdown = (seconds: number): string => {
  const safeSeconds = Math.max(0, Number(seconds) || 0);
  const minutes = Math.floor(safeSeconds / 60);
  const remainder = safeSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`;
};

export const isSafeWechatCheckoutUrl = (checkoutUrl: unknown): checkoutUrl is string => {
  if (typeof checkoutUrl !== 'string') return false;

  try {
    const url = new URL(checkoutUrl);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
};

export const isDemoWechatCheckoutUrl = (checkoutUrl: unknown): checkoutUrl is string => {
  if (typeof checkoutUrl !== 'string') return false;

  try {
    const url = new URL(checkoutUrl);
    return url.searchParams.get('demo') === '1';
  } catch {
    return false;
  }
};
