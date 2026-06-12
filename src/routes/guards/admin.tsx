import { Outlet } from 'react-router';
import RequireRole from '../../components/routing/RequireRole';

export default function AdminGuard() {
  return (
    <RequireRole allowedRoles={['admin']}>
      <Outlet />
    </RequireRole>
  );
}
