import { Navigate } from 'react-router-dom';
import { useAuth } from './auth-context';

export default function Home() {
  const { user, loading } = useAuth();

  if (loading) return <p className="center muted">Loading...</p>;
  if (!user) return <Navigate to="/login" replace />;

  if (user.role === 'admin') return <Navigate to="/admin" replace />;
  if (user.role === 'professional') return <Navigate to="/work" replace />;
  if (user.residentStatus === 'approved') return <Navigate to="/directory" replace />;

  return (
    <div className="card narrow">
      <h2>Almost there, {user.name}</h2>
      <p>
        {user.residentStatus === 'rejected'
          ? 'Your request was rejected by the building admin.'
          : 'Your request is waiting for the building admin to approve it.'}
      </p>
    </div>
  );
}
