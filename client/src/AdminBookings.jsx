import { useEffect, useState } from 'react';
import { api } from './api';
import Badge from './Badge';

export default function AdminBookings() {
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api('/admin/bookings')
      .then(setItems)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <section className="card">
      <h2>Upcoming visits</h2>
      {error && <p className="error">{error}</p>}
      {loading && <p className="muted">Loading...</p>}
      {!loading && items.length === 0 && <p className="muted">No upcoming visits.</p>}
      <ul className="list">
        {items.map((b) => (
          <li key={b.id} className="item">
            <div className="item-main">
              <strong>
                {b.date} · {b.start}-{b.end}
              </strong>
              <span>
                {b.professional_name} ({b.profession}) → {b.resident_name},{' '}
                {b.wing ? `${b.wing}-` : ''}
                {b.flat}, {b.building}
              </span>
            </div>
            <Badge status={b.status} />
          </li>
        ))}
      </ul>
    </section>
  );
}
