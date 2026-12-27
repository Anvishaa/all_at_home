const API = 'http://localhost:3000/api';

export async function api(path, options = {}) {
  const res = await fetch(API + path, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });

  let data;
  try {
    data = await res.json();
  } catch {
    throw new Error(`${path} replied ${res.status} with a non-JSON page. Is the route mounted?`);
  }

  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}
