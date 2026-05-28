import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';

const RequireRole = ({ allowedRoles, children }) => {
  const location = useLocation();
  const role = useSelector((state) => state.user.role);
  const isAllowed = allowedRoles.includes(role);

  if (!role) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (!isAllowed) {
    return <Navigate to={role === 'admin' || role === 'merchant' ? '/layout' : '/'} replace />;
  }

  return children || <Outlet />;
};

export default RequireRole;
