import { useCallback, useEffect, useState } from 'react';
import { fetchDeliveryPackageTracking } from '../api/deliveries';

const useDeliveryTracking = (packageId, { interval = 8000, enabled = true } = {}) => {
  const [tracking, setTracking] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const refresh = useCallback(async () => {
    if (!packageId || !enabled) {
      setTracking(null);
      return null;
    }
    setLoading(true);
    try {
      const nextTracking = await fetchDeliveryPackageTracking(packageId);
      setTracking(nextTracking);
      setError(null);
      return nextTracking;
    } catch (nextError) {
      setError(nextError);
      return null;
    } finally {
      setLoading(false);
    }
  }, [enabled, packageId]);

  useEffect(() => {
    refresh();
    if (!packageId || !enabled || !interval) return undefined;
    const timer = window.setInterval(refresh, interval);
    return () => window.clearInterval(timer);
  }, [enabled, interval, packageId, refresh]);

  return { tracking, loading, error, refresh };
};

export default useDeliveryTracking;
