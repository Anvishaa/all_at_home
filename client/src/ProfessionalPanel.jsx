import { useEffect, useState } from 'react';
import { api } from './api';
import Badge from './Badge';

export default function ProfessionalPanel() {
  const [buildings, setBuildings] = useState([]);
  const [requests, setRequests] = useState([]);
  const [buildingId, setBuildingId] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api('/buildings')
      .then(setBuildings)
      .catch((e) => setError(e.message));
    api('/professional/requests')
      .then(setRequests)
      .catch((e) => setError(e.message));
  }, []);

  async function sendRequest() {
    setError('');
    try {
      await api('/professional/requests', {
        method: 'POST',
        body: JSON.stringify({ buildingId }),
      });
      setRequests(await api('/professional/requests'));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section className="card">
      <h2>Buildings you serve</h2>
      {error && <p className="error">{error}</p>}
      <div className="row">
        <select value={buildingId} onChange={(e) => setBuildingId(e.target.value)}>
          <option value="">Select building</option>
          {buildings.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
        <button className="btn" onClick={sendRequest} disabled={!buildingId}>
          Request to serve
        </button>
      </div>
      {requests.length === 0 && <p className="muted">No requests yet.</p>}
      <ul className="list">
        {requests.map((r) => (
          <li key={r.building_id} className="item">
            <span>{r.name}</span>
            <Badge status={r.status} />
          </li>
        ))}
      </ul>
    </section>
  );
}
