import { Navigate } from 'react-router-dom';
import { useAuth } from './auth-context';

export default function ProtectedRoute({ roles, children }) {
  const { user, loading } = useAuth();

  if (loading) return <p className="center muted">Loading...</p>;
  if (!user) return <Navigate to="/login" replace />;
  if (!roles.includes(user.role)) return <Navigate to="/" replace />;

  // a resident who is not approved yet only sees the waiting screen on "/"
  if (user.role === 'resident' && user.residentStatus !== 'approved') {
    return <Navigate to="/" replace />;
  }

  return children;
}
