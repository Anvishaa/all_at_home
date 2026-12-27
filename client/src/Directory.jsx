import { useEffect, useState } from 'react';
import { api } from './api';
import MyBookings from './MyBookings';
import Reviews from './Reviews';
import { formatDate, formatTime, todayString } from './format';
import { START_TIMES, durationsFor, durationLabel, toMinutes, toHHMM } from './bookingRules';

function BookForm({ professionalId, onDone }) {
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('10:00');
  const [duration, setDuration] = useState(60);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  // only offer durations that still end before closing time for this start
  const durations = durationsFor(startTime);
  const minutes = durations.includes(duration) ? duration : durations[durations.length - 1];
  const endTime = toHHMM(toMinutes(startTime) + minutes);

  async function submit(e) {
    e.preventDefault();
    setError('');
    try {
      await api('/bookings', {
        method: 'POST',
        body: JSON.stringify({ professionalId, date, startTime, durationMinutes: minutes, note }),
      });
      onDone();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <form className="book-form" onSubmit={submit}>
      <div className="row">
        <label className="field">
          <span>Day</span>
          <input
            type="date"
            value={date}
            min={todayString()}
            onChange={(e) => setDate(e.target.value)}
            required
          />
        </label>
        <label className="field">
          <span>Arrives at</span>
          <select value={startTime} onChange={(e) => setStartTime(e.target.value)}>
            {START_TIMES.map((t) => (
              <option key={t} value={t}>
                {formatTime(t)}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>For how long</span>
          <select value={minutes} onChange={(e) => setDuration(Number(e.target.value))}>
            {durations.map((d) => (
              <option key={d} value={d}>
                {durationLabel(d)}
              </option>
            ))}
          </select>
        </label>
      </div>
      {date && (
        <p className="muted">
          {formatDate(date)}, {formatTime(startTime)} to {formatTime(endTime)}
        </p>
      )}
      <input
        placeholder="What needs fixing?"
        value={note}
        maxLength={300}
        onChange={(e) => setNote(e.target.value)}
      />
      <button className="btn small" type="submit">
        Send request
      </button>
      {error && <p className="error">{error}</p>}
    </form>
  );
}

export default function Directory() {
  const [pros, setPros] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [bookingId, setBookingId] = useState(null);
  const [reviewsId, setReviewsId] = useState(null);
  const [bookingsKey, setBookingsKey] = useState(0);
  const [directoryKey, setDirectoryKey] = useState(0);

  useEffect(() => {
    api('/directory/professionals')
      .then(setPros)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [directoryKey]);

  return (
    <>
      <section className="card">
        <h2>Trusted professionals in your building</h2>
        {error && <p className="error">{error}</p>}
        {loading && <p className="muted">Loading...</p>}
        {!loading && pros.length === 0 && (
          <p className="muted">No professionals approved yet.</p>
        )}
        <ul className="list">
          {pros.map((p) => (
            <li key={p.id} className="item">
              <div className="item-main">
                <strong>{p.name}</strong>
                <span>
                  {p.profession} · {p.phone || 'no phone'}
                </span>
                <span className="stars">
                  {p.avg_rating ? `${p.avg_rating}★ (${p.review_count})` : 'no reviews yet'}
                </span>
              </div>
              <div className="item-actions">
                <button
                  className="btn small"
                  onClick={() => setBookingId(bookingId === p.id ? null : p.id)}
                >
                  {bookingId === p.id ? 'Close' : 'Book'}
                </button>
                <button
                  className="btn small ghost"
                  onClick={() => setReviewsId(reviewsId === p.id ? null : p.id)}
                >
                  {reviewsId === p.id ? 'Hide reviews' : 'Reviews'}
                </button>
              </div>
              {bookingId === p.id && (
                <div className="item-extra">
                  <BookForm
                    professionalId={p.id}
                    onDone={() => {
                      setBookingId(null);
                      setBookingsKey((k) => k + 1);
                    }}
                  />
                </div>
              )}
              {reviewsId === p.id && (
                <div className="item-extra">
                  <Reviews
                    professionalId={p.id}
                    onChanged={() => setDirectoryKey((k) => k + 1)}
                  />
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>

      <MyBookings role="resident" refreshKey={bookingsKey} />
    </>
  );
}
