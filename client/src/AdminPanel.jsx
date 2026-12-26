import { useEffect, useState } from 'react';
import { api } from './api';

export default function AdminPanel() {
  const [pending, setPending] = useState([]);
  const [pendingPros, setPendingPros] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/admin/residents?status=pending')
      .then(setPending)
      .catch((err) => setError(err.message));
    api('/admin/professionals?status=pending')
      .then(setPendingPros)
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

  async function decidePro(buildingId, professionalId, status) {
    try {
      await api(`/admin/professionals/${buildingId}/${professionalId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setPendingPros((list) =>
        list.filter((p) => !(p.building_id === buildingId && p.id === professionalId))
      );
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      {error && <p>{error}</p>}

      <h2>Pending residents</h2>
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

      <h2>Pending professionals</h2>
      {pendingPros.length === 0 && <p>No pending requests.</p>}
      <ul>
        {pendingPros.map((p) => (
          <li key={`${p.building_id}-${p.id}`}>
            {p.name} · {p.profession} · {p.phone || 'no phone'}{' '}
            <button onClick={() => decidePro(p.building_id, p.id, 'approved')}>Approve</button>
            <button onClick={() => decidePro(p.building_id, p.id, 'rejected')}>Reject</button>
          </li>
        ))}
      </ul>
    </div>
  );
}