import React from 'react';
import { Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';

const BlockAdminRoute = ({ children }) => {
  const role = useSelector((state) => state.user.role);

  if (role === 'admin') {
    return <Navigate to="/layout" replace />;
  }

  return children;
};

export default BlockAdminRoute;
