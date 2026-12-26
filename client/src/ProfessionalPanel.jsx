import { useEffect, useState } from 'react';
import { api } from './api';

export default function ProfessionalPanel() {
  const [buildings, setBuildings] = useState([]);
  const [requests, setRequests] = useState([]);
  const [buildingId, setBuildingId] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api('/buildings').then(setBuildings).catch((e) => setError(e.message));
    api('/professional/requests').then(setRequests).catch((e) => setError(e.message));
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
    <div>
      <h2>Buildings you serve</h2>
      {error && <p>{error}</p>}
      <select value={buildingId} onChange={(e) => setBuildingId(e.target.value)}>
        <option value="">Select building</option>
        {buildings.map((b) => (
          <option key={b.id} value={b.id}>{b.name}</option>
        ))}
      </select>
      <button onClick={sendRequest}>Request to serve this building</button>

      <ul>
        {requests.map((r) => (
          <li key={r.building_id}>{r.name}: {r.status}</li>
        ))}
      </ul>
    </div>
  );
}