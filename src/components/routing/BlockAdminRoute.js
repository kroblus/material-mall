import React from 'react';
import { Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import RouteLoading from './RouteLoading';

const BlockAdminRoute = ({ children }) => {
  const role = useSelector((state) => state.user.role);
  const sessionChecked = useSelector((state) => state.user.sessionChecked);

  if (!sessionChecked) {
    return <RouteLoading />;
  }

  if (role === 'admin' || role === 'deliveryman') {
    return <Navigate to="/layout" replace />;
  }

  return children;
};

export default BlockAdminRoute;
