import { useEffect, useState } from 'react';
import { api } from './api';
import Login from './Login';
import Signup from './Signup';
import AdminPanel from './AdminPanel';
import ProfessionalPanel from './ProfessionalPanel';
import Directory from './Directory';
import MyBookings from './MyBookings';
import AdminBookings from './AdminBookings';

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState('login');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    api('/auth/me')
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  async function handleLogout() {
    await api('/auth/logout', { method: 'POST' });
    setUser(null);
  }

  if (loading) return <p>Loading...</p>;

  if (!user) {
    if (mode === 'signup') {
      return (
        <>
          <Signup
            onSignedUp={() => {
              setNotice('Account created. Log in to continue.');
              setMode('login');
            }}
          />
          <button onClick={() => setMode('login')}>Back to login</button>
        </>
      );
    }
    return (
      <>
        {notice && <p>{notice}</p>}
        <Login onLogin={setUser} />
        <button onClick={() => setMode('signup')}>Create an account</button>
      </>
    );
  }

  if (user.role === 'resident' && user.residentStatus !== 'approved') {
    return (
      <div>
        <h2>Hi, {user.name}</h2>
        <p>
          {user.residentStatus === 'rejected'
            ? 'Your request was rejected by the building admin.'
            : 'Your request is waiting for the building admin to approve it.'}
        </p>
        <button onClick={handleLogout}>Log out</button>
      </div>
    );
  }

  return (
    <div>
      <h1>Allathome</h1>
      <p>Hi, {user.name} ({user.role})</p>
      <button onClick={handleLogout}>Log out</button>
      {user.role === 'admin' && (
        <>
          <AdminPanel />
          <AdminBookings />
        </>
      )}
      {user.role === 'professional' && (
        <>
          <ProfessionalPanel />
          <MyBookings role="professional" />
        </>
      )}
      {user.role === 'resident' && <Directory />}
    </div>
  );
}