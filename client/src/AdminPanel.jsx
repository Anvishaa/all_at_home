import { useEffect, useState } from 'react';
import { api } from './api';

export default function AdminPanel() {
  const [pending, setPending] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/admin/residents?status=pending')
      .then(setPending)
      .catch((err) => setError(err.message));
  }, []);

  async function decide(id, status) {
    try {
      await api(`/admin/residents/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setPending((list) => list.filter((r) => r.id !== id));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <h2>Pending residents</h2>
      {error && <p>{error}</p>}
      {pending.length === 0 && <p>No pending requests.</p>}
      <ul>
        {pending.map((r) => (
          <li key={r.id}>
            {r.name} · {r.wing ? `${r.wing}-` : ''}{r.flat} · {r.residency_type} · {r.phone || 'no phone'}{' '}
            <button onClick={() => decide(r.id, 'approved')}>Approve</button>
            <button onClick={() => decide(r.id, 'rejected')}>Reject</button>
          </li>
        ))}
      </ul>
    </div>
  );
}