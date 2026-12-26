import { useEffect, useState } from 'react';
import { api } from './api';

export default function AdminBookings() {
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/admin/bookings')
      .then(setItems)
      .catch((e) => setError(e.message));
  }, []);

  return (
    <div>
      <h2>Upcoming visits</h2>
      {error && <p>{error}</p>}
      {items.length === 0 && <p>No upcoming visits.</p>}
      <ul>
        {items.map((b) => (
          <li key={b.id}>
            {b.date} {b.start}-{b.end} · {b.professional_name} ({b.profession}) →{' '}
            {b.resident_name}, {b.wing ? `${b.wing}-` : ''}{b.flat}, {b.building} · {b.status}
          </li>
        ))}
      </ul>
    </div>
  );
}