import { useEffect, useState } from 'react';
import { api } from './api';
import Badge from './Badge';
import { formatDate, formatDateTime, formatTime, groupByDate } from './format';

// The popup a professional sees before confirming a request that overlaps other requests.
function ConfirmModal({ booking, info, onConfirm, onClose }) {
  const n = info.overlapping.length;
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>
          Confirming will decline {n} other request{n === 1 ? '' : 's'}
        </h3>
        <p className="muted">
          You are confirming {booking.resident_name} on {formatDate(booking.date)},{' '}
          {formatTime(booking.start)} to {formatTime(booking.end)}. This request was made on{' '}
          {formatDateTime(info.requestedAt)}.
        </p>

        {info.earlierCount > 0 ? (
          <p className="warning">
            {info.earlierCount} of these request{info.earlierCount === 1 ? ' was' : 's were'} made
            before this one.
          </p>
        ) : (
          <p className="muted">This is the earliest request for this time.</p>
        )}

        <ul className="list">
          {info.overlapping.map((o) => (
            <li key={o.id} className="item">
              <div className="item-main">
                <strong>
                  {o.resident_name} · {o.wing ? `${o.wing}-` : ''}
                  {o.flat}
                </strong>
                <span>
                  {formatTime(o.start)} to {formatTime(o.end)}
                </span>
                <span className="muted">Requested {formatDateTime(o.created_at)}</span>
              </div>
            </li>
          ))}
        </ul>

        <div className="row">
          <button className="btn" onClick={onConfirm}>
            Confirm and decline {n}
          </button>
          <button className="btn ghost" onClick={onClose}>
            Go back
          </button>
        </div>
      </div>
    </div>
  );
}

export default function MyBookings({ role, refreshKey = 0 }) {
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(null); // { booking, info } while the popup is open

  useEffect(() => {
    api('/bookings/mine')
      .then(setItems)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [refreshKey]);

  async function change(id, status) {
    setError('');
    try {
      await api(`/bookings/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
    } catch (err) {
      setError(err.message);
    }
    // reload either way: if the change failed, the list may be out of date
    try {
      setItems(await api('/bookings/mine'));
    } catch (err) {
      setError(err.message);
    }
  }

  // Ask the server what confirming would do. If other requests overlap, warn first.
  async function startConfirm(b) {
    setError('');
    try {
      const info = await api(`/bookings/${b.id}/conflicts`);
      if (info.overlapping.length === 0) {
        await change(b.id, 'confirmed');
      } else {
        setPending({ booking: b, info });
      }
    } catch (err) {
      setError(err.message);
    }
  }

  async function confirmPending() {
    const id = pending.booking.id;
    setPending(null);
    await change(id, 'confirmed');
  }

  return (
    <section className="card">
      <h2>My bookings</h2>
      {error && <p className="error">{error}</p>}
      {loading && <p className="muted">Loading...</p>}
      {!loading && items.length === 0 && <p className="muted">No bookings yet.</p>}

      {groupByDate(items).map((g) => (
        <div key={g.date} className="group">
          <h3 className="group-title">{formatDate(g.date)}</h3>
          <ul className="list">
            {g.items.map((b) => (
              <li key={b.id} className="item">
                <div className="item-main">
                  <strong>
                    {formatTime(b.start)} – {formatTime(b.end)}
                  </strong>
                  <span>
                    {role === 'resident'
                      ? `${b.professional_name} (${b.profession})`
                      : `${b.resident_name} · ${b.wing ? b.wing + '-' : ''}${b.flat}, ${b.building}`}
                  </span>
                  {b.note && <span className="muted">“{b.note}”</span>}
                  {b.status === 'requested' && (
                    <span className="muted">Requested {formatDateTime(b.created_at)}</span>
                  )}
                  {b.status === 'cancelled' && b.cancel_reason && (
                    <span className="muted">{b.cancel_reason}</span>
                  )}
                </div>
                <div className="item-actions">
                  <Badge status={b.status} />
                  {role === 'professional' && b.status === 'requested' && (
                    <>
                      <button className="btn small" onClick={() => startConfirm(b)}>
                        Confirm
                      </button>
                      <button className="btn small danger" onClick={() => change(b.id, 'cancelled')}>
                        Decline
                      </button>
                    </>
                  )}
                  {role === 'professional' && b.status === 'confirmed' && (
                    <>
                      <button className="btn small" onClick={() => change(b.id, 'completed')}>
                        Mark done
                      </button>
                      <button className="btn small danger" onClick={() => change(b.id, 'cancelled')}>
                        Cancel
                      </button>
                    </>
                  )}
                  {role === 'resident' && (b.status === 'requested' || b.status === 'confirmed') && (
                    <button className="btn small danger" onClick={() => change(b.id, 'cancelled')}>
                      Cancel
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      ))}

      {pending && (
        <ConfirmModal
          booking={pending.booking}
          info={pending.info}
          onConfirm={confirmPending}
          onClose={() => setPending(null)}
        />
      )}
    </section>
  );
}
