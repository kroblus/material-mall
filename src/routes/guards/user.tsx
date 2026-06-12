import { Outlet } from 'react-router';
import RequireRole from '../../components/routing/RequireRole';

export default function UserGuard() {
  return (
    <RequireRole allowedRoles={['user']}>
      <Outlet />
    </RequireRole>
  );
}
