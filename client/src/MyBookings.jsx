import { useEffect, useState } from 'react';
import { api } from './api';

export default function MyBookings({ role, refreshKey = 0 }) {
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/bookings/mine')
      .then(setItems)
      .catch((e) => setError(e.message));
  }, [refreshKey]);

  async function change(id, status) {
    setError('');
    try {
      await api(`/bookings/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setItems(await api('/bookings/mine'));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <h2>My bookings</h2>
      {error && <p>{error}</p>}
      {items.length === 0 && <p>No bookings yet.</p>}
      <ul>
        {items.map((b) => (
          <li key={b.id}>
            {b.date} {b.start} ·{' '}
            {role === 'resident'
              ? `${b.professional_name} (${b.profession})`
              : `${b.resident_name}, ${b.wing ? b.wing + '-' : ''}${b.flat}, ${b.building}`}{' '}
            · {b.status}
            {b.note ? ` · "${b.note}"` : ''}{' '}
            {role === 'professional' && b.status === 'requested' && (
              <button onClick={() => change(b.id, 'confirmed')}>Confirm</button>
            )}
            {role === 'professional' && b.status === 'confirmed' && (
              <button onClick={() => change(b.id, 'completed')}>Mark done</button>
            )}
            {(b.status === 'requested' || b.status === 'confirmed') && (
              <button onClick={() => change(b.id, 'cancelled')}>Cancel</button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}