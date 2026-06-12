import { Outlet } from 'react-router';
import RequireRole from '../../components/routing/RequireRole';

export default function AdminOrDeliverymanGuard() {
  return (
    <RequireRole allowedRoles={['admin', 'deliveryman']}>
      <Outlet />
    </RequireRole>
  );
}
