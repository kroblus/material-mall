import React, { useEffect, useMemo } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, Polyline, TileLayer, useMap } from 'react-leaflet';
import { useTranslation } from 'react-i18next';
import 'leaflet/dist/leaflet.css';
import './DeliveryTrackingMap.css';

const DEFAULT_CENTER = [31.2304, 121.4737];

const courierIcon = L.divIcon({
  className: 'delivery-map-marker-shell',
  html: '<span class="delivery-map-marker"><span class="delivery-map-marker-dot"></span></span>',
  iconSize: [30, 30],
  iconAnchor: [15, 15],
});

const toPosition = (location) => {
  const latitude = Number(location?.latitude);
  const longitude = Number(location?.longitude);
  return Number.isFinite(latitude) && Number.isFinite(longitude)
    ? [latitude, longitude]
    : null;
};

const formatUpdateAge = (value, t) => {
  if (!value) return t('order.delivery.map.waitingLocation');
  const seconds = Math.max(0, Math.round((Date.now() - new Date(value).getTime()) / 1000));
  if (seconds < 60) return t('order.delivery.map.updatedSeconds', { count: seconds });
  return t('order.delivery.map.updatedMinutes', { count: Math.floor(seconds / 60) });
};

const isStale = (value) => value && Date.now() - new Date(value).getTime() > 30000;

const MapViewport = ({ positions }) => {
  const map = useMap();

  useEffect(() => {
    const timer = window.setTimeout(() => {
      map.invalidateSize();
      if (positions.length === 1) {
        map.setView(positions[0], 15);
      } else if (positions.length > 1) {
        map.fitBounds(positions, { padding: [28, 28], maxZoom: 16 });
      }
    }, 80);
    return () => window.clearTimeout(timer);
  }, [map, positions]);

  return null;
};

const DeliveryTrackingMap = ({ tracking, height = 360, loading = false }) => {
  const { t } = useTranslation();
  const positions = useMemo(
    () => (tracking?.locations || []).map(toPosition).filter(Boolean),
    [tracking?.locations]
  );
  const latestPosition = toPosition(tracking?.latestLocation) || positions[positions.length - 1] || null;
  const recordedAt = tracking?.latestLocation?.recordedAt;
  const stale = isStale(recordedAt);

  return (
    <section className="delivery-map-frame" aria-label={t('order.delivery.map.ariaLabel')}>
      <div className="delivery-map-meta">
        <div>
          <strong>{tracking?.trackingEnabled ? t('order.delivery.map.liveLocation') : t('order.delivery.map.sharingPaused')}</strong>
          <span className={stale ? 'delivery-map-stale' : ''}>
            {loading ? t('order.delivery.map.refreshing') : formatUpdateAge(recordedAt, t)}
          </span>
        </div>
        <span className="delivery-map-accuracy">
          {tracking?.latestLocation?.accuracyMeters != null
            ? t('order.delivery.map.accuracy', { meters: Math.round(tracking.latestLocation.accuracyMeters) })
            : t('order.delivery.map.noGpsFix')}
        </span>
      </div>
      <div className="delivery-map-canvas" style={{ height }}>
        <MapContainer
          center={latestPosition || DEFAULT_CENTER}
          zoom={latestPosition ? 15 : 12}
          scrollWheelZoom
          className="delivery-map-leaflet"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <MapViewport positions={positions} />
          {positions.length > 1 ? (
            <Polyline positions={positions} pathOptions={{ color: '#2674d9', weight: 5, opacity: 0.88 }} />
          ) : null}
          {latestPosition ? <Marker position={latestPosition} icon={courierIcon} /> : null}
        </MapContainer>
        {!latestPosition ? (
          <div className="delivery-map-empty">
            <strong>{t('order.delivery.map.waitingCourier')}</strong>
            <span>{t('order.delivery.map.routeAfterSharing')}</span>
          </div>
        ) : null}
      </div>
    </section>
  );
};

export default DeliveryTrackingMap;
