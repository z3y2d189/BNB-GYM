import { Navigate, useLocation } from 'react-router-dom';
import useAuth from '../hooks/useAuth';
import useSettings from '../hooks/useSettings';
import LoadingState from './LoadingState';

// Wrap any route that needs a signed-in user. Redirects to /login while
// remembering where the visitor was trying to go.
export default function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth();
  const { t } = useSettings();
  const location = useLocation();

  if (loading) {
    return <LoadingState message={t.dashboard.loadingMessage} variant="screen" />;
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (user.status !== 'approved') {
    return <Navigate to={`/account/${user.status}`} replace />;
  }

  if (roles && !roles.includes(user.role)) {
    const dashboardByRole = {
      member: '/dashboard',
      trainer: '/trainer/dashboard',
      admin: '/admin/dashboard',
    };
    return <Navigate to={dashboardByRole[user.role] || '/'} replace />;
  }

  return children;
}
