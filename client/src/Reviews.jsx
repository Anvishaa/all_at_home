import { useEffect, useState } from 'react';
import { api } from './api';

export default function Reviews({ professionalId, onChanged }) {
  const [data, setData] = useState({ reviews: [], canReview: false });
  const [rating, setRating] = useState('5');
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api(`/reviews/${professionalId}`)
      .then(setData)
      .catch((e) => setError(e.message));
  }, [professionalId]);

  async function submit(e) {
    e.preventDefault();
    setError('');
    try {
      await api('/reviews', {
        method: 'POST',
        body: JSON.stringify({ professionalId, rating, comment }),
      });
      setData(await api(`/reviews/${professionalId}`));
      setComment('');
      onChanged();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      {error && <p>{error}</p>}
      {data.reviews.length === 0 && <p>No reviews yet.</p>}
      <ul>
        {data.reviews.map((r) => (
          <li key={r.id}>
            {r.rating}★ · {r.comment || 'no comment'} · {r.date}
            {r.mine ? ' (your review)' : ''}
          </li>
        ))}
      </ul>

      {data.canReview ? (
        <form onSubmit={submit}>
          <select value={rating} onChange={(e) => setRating(e.target.value)}>
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>{n} stars</option>
            ))}
          </select>
          <input
            placeholder="Comment (optional)"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />
          <button type="submit">Submit review</button>
        </form>
      ) : (
        <p>You can review after a completed visit.</p>
      )}
    </div>
  );
}