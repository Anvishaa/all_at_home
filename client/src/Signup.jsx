import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from './api';

export default function Signup() {
  const navigate = useNavigate();
  const [role, setRole] = useState('resident');
  const [buildings, setBuildings] = useState([]);
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    buildingId: '',
    wing: '',
    flat: '',
    residencyType: 'owner',
    profession: '',
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api('/buildings')
      .then(setBuildings)
      .catch((err) => setError(err.message));
  }, []);

  function update(e) {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await api('/auth/signup', {
        method: 'POST',
        body: JSON.stringify({ ...form, role }),
      });
      navigate('/login', { state: { notice: 'Account created. Log in to continue.' } });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card narrow form" onSubmit={handleSubmit}>
      <h2>Create an account</h2>

      <label>
        I am a
        <select value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="resident">Resident</option>
          <option value="professional">Professional</option>
        </select>
      </label>

      <label>
        Name
        <input name="name" value={form.name} onChange={update} required />
      </label>
      <label>
        Email
        <input name="email" type="email" value={form.email} onChange={update} required />
      </label>
      <label>
        Phone
        <input name="phone" value={form.phone} onChange={update} />
      </label>
      <label>
        Password (min 8 characters)
        <input
          name="password"
          type="password"
          value={form.password}
          onChange={update}
          minLength={8}
          required
        />
      </label>

      {role === 'resident' && (
        <>
          <label>
            Building
            <select name="buildingId" value={form.buildingId} onChange={update} required>
              <option value="">Select building</option>
              {buildings.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Wing
            <input name="wing" value={form.wing} onChange={update} />
          </label>
          <label>
            Flat
            <input name="flat" value={form.flat} onChange={update} required />
          </label>
          <label>
            I am an
            <select name="residencyType" value={form.residencyType} onChange={update}>
              <option value="owner">Owner</option>
              <option value="tenant">Tenant</option>
            </select>
          </label>
        </>
      )}

      {role === 'professional' && (
        <label>
          Profession (e.g. plumber)
          <input name="profession" value={form.profession} onChange={update} required />
        </label>
      )}

      {error && <p className="error">{error}</p>}
      <button className="btn" type="submit" disabled={busy}>
        {busy ? 'Creating...' : 'Sign up'}
      </button>
      <p className="muted">
        Already have an account? <Link to="/login">Log in</Link>
      </p>
    </form>
  );
}
