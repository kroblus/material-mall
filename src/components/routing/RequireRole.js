import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import RouteLoading from './RouteLoading';

const RequireRole = ({ allowedRoles, children }) => {
  const location = useLocation();
  const role = useSelector((state) => state.user.role);
  const sessionChecked = useSelector((state) => state.user.sessionChecked);
  const isAllowed = allowedRoles.includes(role);

  if (!sessionChecked) {
    return <RouteLoading />;
  }

  if (!role) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (!isAllowed) {
    return <Navigate to={role === 'admin' || role === 'merchant' || role === 'deliveryman' ? '/layout' : '/'} replace />;
  }

  return children || <Outlet />;
};

export default RequireRole;
