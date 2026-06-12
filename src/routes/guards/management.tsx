import { Outlet } from 'react-router';
import RequireRole from '../../components/routing/RequireRole';

export default function ManagementGuard() {
  return (
    <RequireRole allowedRoles={['admin', 'merchant', 'deliveryman']}>
      <Outlet />
    </RequireRole>
  );
}
