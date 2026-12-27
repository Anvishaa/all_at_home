import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from './auth-context';

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  return (
    <>
      <header className="navbar">
        <span className="brand">Allathome</span>
        <nav>
          {user?.role === 'resident' && user.residentStatus === 'approved' && (
            <NavLink to="/directory">Directory</NavLink>
          )}
          {user?.role === 'professional' && <NavLink to="/work">My work</NavLink>}
          {user?.role === 'admin' && <NavLink to="/admin">Admin</NavLink>}
        </nav>
        <div className="spacer" />
        {user ? (
          <>
            <span className="muted">
              {user.name} · {user.role}
            </span>
            <button className="btn small ghost" onClick={handleLogout}>
              Log out
            </button>
          </>
        ) : (
          <nav>
            <NavLink to="/login">Log in</NavLink>
            <NavLink to="/signup">Sign up</NavLink>
          </nav>
        )}
      </header>
      <main className="container">
        <Outlet />
      </main>
    </>
  );
}
