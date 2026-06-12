import { Outlet } from 'react-router';
import BlockAdminRoute from '../../components/routing/BlockAdminRoute';

export default function StorefrontGuard() {
  return (
    <BlockAdminRoute>
      <Outlet />
    </BlockAdminRoute>
  );
}
