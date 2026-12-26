import { useEffect, useState } from 'react';
import { api } from './api';

export default function Signup({ onSignedUp }) {
  const [role, setRole] = useState('resident');
  const [buildings, setBuildings] = useState([]);
  const [form, setForm] = useState({
    name: '', email: '', phone: '', password: '',
    buildingId: '', wing: '', flat: '', residencyType: 'owner', profession: '',
  });
  const [error, setError] = useState('');

  useEffect(() => {
    api('/buildings').then(setBuildings).catch((err) => setError(err.message));
  }, []);

  function update(e) {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      await api('/auth/signup', {
        method: 'POST',
        body: JSON.stringify({ ...form, role }),
      });
      onSignedUp();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <h2>Sign up</h2>
      <select value={role} onChange={(e) => setRole(e.target.value)}>
        <option value="resident">Resident</option>
        <option value="professional">Professional</option>
      </select>

      <input name="name" placeholder="Name" value={form.name} onChange={update} />
      <input name="email" type="email" placeholder="Email" value={form.email} onChange={update} />
      <input name="phone" placeholder="Phone" value={form.phone} onChange={update} />
      <input name="password" type="password" placeholder="Password (min 8)" value={form.password} onChange={update} />

      {role === 'resident' && (
        <>
          <select name="buildingId" value={form.buildingId} onChange={update}>
            <option value="">Select building</option>
            {buildings.map((b) => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>
          <input name="wing" placeholder="Wing" value={form.wing} onChange={update} />
          <input name="flat" placeholder="Flat" value={form.flat} onChange={update} />
          <select name="residencyType" value={form.residencyType} onChange={update}>
            <option value="owner">Owner</option>
            <option value="tenant">Tenant</option>
          </select>
        </>
      )}

      {role === 'professional' && (
        <input name="profession" placeholder="Profession (e.g. plumber)" value={form.profession} onChange={update} />
      )}

      <button type="submit">Sign up</button>
      {error && <p>{error}</p>}
    </form>
  );
}