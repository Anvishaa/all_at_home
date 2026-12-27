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
    <>
      {error && <p className="error">{error}</p>}

      <section className="card">
        <h2>Pending residents</h2>
        {pending.length === 0 && <p className="muted">No pending requests.</p>}
        <ul className="list">
          {pending.map((r) => (
            <li key={r.id} className="item">
              <div className="item-main">
                <strong>{r.name}</strong>
                <span>
                  {r.wing ? `${r.wing}-` : ''}
                  {r.flat} · {r.residency_type} · {r.phone || 'no phone'}
                </span>
              </div>
              <div className="item-actions">
                <button className="btn small" onClick={() => decide(r.id, 'approved')}>
                  Approve
                </button>
                <button className="btn small danger" onClick={() => decide(r.id, 'rejected')}>
                  Reject
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="card">
        <h2>Pending professionals</h2>
        {pendingPros.length === 0 && <p className="muted">No pending requests.</p>}
        <ul className="list">
          {pendingPros.map((p) => (
            <li key={`${p.building_id}-${p.id}`} className="item">
              <div className="item-main">
                <strong>{p.name}</strong>
                <span>
                  {p.profession} · {p.phone || 'no phone'}
                </span>
              </div>
              <div className="item-actions">
                <button
                  className="btn small"
                  onClick={() => decidePro(p.building_id, p.id, 'approved')}
                >
                  Approve
                </button>
                <button
                  className="btn small danger"
                  onClick={() => decidePro(p.building_id, p.id, 'rejected')}
                >
                  Reject
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
