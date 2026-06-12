import React from 'react';

const RouteLoading = () => (
  <div
    role="status"
    aria-live="polite"
    style={{
      minHeight: '100vh',
      display: 'grid',
      placeItems: 'center',
      background: '#f6f1e7',
      color: '#214f44',
      padding: '16px',
    }}
  >
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
      <span
        aria-hidden="true"
        style={{
          width: 30,
          height: 30,
          border: '3px solid rgba(33, 79, 68, 0.18)',
          borderTopColor: '#214f44',
          borderRadius: '999px',
          animation: 'route-loading-spin 900ms linear infinite',
        }}
      />
      <span style={{ color: '#7b7164', fontSize: 14 }}>
        Loading...
      </span>
      <style>
        {'@keyframes route-loading-spin { to { transform: rotate(360deg); } }'}
      </style>
    </div>
  </div>
);

export default RouteLoading;
