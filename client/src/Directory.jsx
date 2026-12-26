import { useEffect, useState } from 'react';
import { api } from './api';
import MyBookings from './MyBookings';
import Reviews from './Reviews';

const SLOTS = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'];

function BookForm({ professionalId, onDone }) {
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState(SLOTS[0]);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    setError('');
    try {
      await api('/bookings', {
        method: 'POST',
        body: JSON.stringify({ professionalId, date, startTime, note }),
      });
      onDone();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <form onSubmit={submit}>
      <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      <select value={startTime} onChange={(e) => setStartTime(e.target.value)}>
        {SLOTS.map((s) => (
          <option key={s} value={s}>{s}</option>
        ))}
      </select>
      <input
        placeholder="What needs fixing?"
        value={note}
        onChange={(e) => setNote(e.target.value)}
      />
      <button type="submit">Confirm booking</button>
      {error && <p>{error}</p>}
    </form>
  );
}

export default function Directory() {
  const [pros, setPros] = useState([]);
  const [error, setError] = useState('');
  const [bookingId, setBookingId] = useState(null);
  const [reviewsId, setReviewsId] = useState(null);
  const [bookingsKey, setBookingsKey] = useState(0);
  const [directoryKey, setDirectoryKey] = useState(0);

  useEffect(() => {
    api('/directory/professionals')
      .then(setPros)
      .catch((e) => setError(e.message));
  }, [directoryKey]);

  return (
    <div>
      <h2>Trusted professionals in your building</h2>
      {error && <p>{error}</p>}
      {pros.length === 0 && <p>No professionals approved yet.</p>}
      <ul>
        {pros.map((p) => (
          <li key={p.id}>
            {p.name} · {p.profession} · {p.phone || 'no phone'} ·{' '}
            {p.avg_rating ? `${p.avg_rating}★ (${p.review_count})` : 'no reviews yet'}{' '}
            <button onClick={() => setBookingId(bookingId === p.id ? null : p.id)}>
              {bookingId === p.id ? 'Close booking' : 'Book'}
            </button>
            <button onClick={() => setReviewsId(reviewsId === p.id ? null : p.id)}>
              {reviewsId === p.id ? 'Hide reviews' : 'Reviews'}
            </button>
            {bookingId === p.id && (
              <BookForm
                professionalId={p.id}
                onDone={() => {
                  setBookingId(null);
                  setBookingsKey((k) => k + 1);
                }}
              />
            )}
            {reviewsId === p.id && (
              <Reviews
                professionalId={p.id}
                onChanged={() => setDirectoryKey((k) => k + 1)}
              />
            )}
          </li>
        ))}
      </ul>

      <MyBookings role="resident" refreshKey={bookingsKey} />
    </div>
  );
}