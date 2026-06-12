import { Outlet } from 'react-router';
import RequireRole from '../../components/routing/RequireRole';

export default function AdminOrMerchantGuard() {
  return (
    <RequireRole allowedRoles={['admin', 'merchant']}>
      <Outlet />
    </RequireRole>
  );
}
