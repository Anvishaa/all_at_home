import { useEffect, useState } from 'react';
import { api } from './api';

export default function Directory() {
  const [pros, setPros] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/directory/professionals')
      .then(setPros)
      .catch((e) => setError(e.message));
  }, []);

  return (
    <div>
      <h2>Trusted professionals in your building</h2>
      {error && <p>{error}</p>}
      {pros.length === 0 && <p>No professionals approved yet.</p>}
      <ul>
        {pros.map((p) => (
          <li key={p.id}>
            {p.name} · {p.profession} · {p.phone || 'no phone'} ·{' '}
            {p.avg_rating ? `${p.avg_rating}★ (${p.review_count})` : 'no reviews yet'}
          </li>
        ))}
      </ul>
    </div>
  );
}