import { Outlet } from 'react-router';
import RequireRole from '../../components/routing/RequireRole';

export default function MerchantGuard() {
  return (
    <RequireRole allowedRoles={['merchant']}>
      <Outlet />
    </RequireRole>
  );
}
