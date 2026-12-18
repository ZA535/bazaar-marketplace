import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { PageLoader } from '../components/ui';
import { ROLES } from '../constants/enums';

/** Requires login. `role` can be ROLES.SELLER (must own a shop) or ROLES.ADMIN. */
export function RequireAuth({ role }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <PageLoader />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  if (role === ROLES.SELLER && !user.shop) return <Navigate to="/seller/onboarding" replace />;
  if (role === ROLES.ADMIN && user.role !== ROLES.ADMIN) return <Navigate to="/" replace />;
  return <Outlet />;
}

/** Pages like login/register: send logged-in users away. */
export function GuestOnly() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <PageLoader />;
  if (user) return <Navigate to={location.state?.from || '/'} replace />;
  return <Outlet />;
}
