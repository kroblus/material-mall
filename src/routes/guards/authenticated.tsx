import { Outlet } from 'react-router';
import RequireRole from '../../components/routing/RequireRole';

export default function AuthenticatedGuard() {
  return (
    <RequireRole allowedRoles={['user', 'merchant', 'admin', 'deliveryman']}>
      <Outlet />
    </RequireRole>
  );
}
