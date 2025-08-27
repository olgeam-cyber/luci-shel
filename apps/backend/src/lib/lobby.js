
import fetch from 'node-fetch';

const LOBBY_BASE = process.env.LOBBY_BASE_URL || 'https://app.lobbypms.com';
const LOBBY_TOKEN = process.env.LOBBY_TOKEN || '';

async function lobbyFetch(path, options = {}) {
  const res = await fetch(`${LOBBY_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${LOBBY_TOKEN}`,
      ...(options.headers || {})
    }
  });
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`Lobby ${res.status}: ${txt}`);
  }
  return res.json();
}

// ⚠️ Reemplaza rutas con las del portal oficial api-docs
export const getAvailability = (params) =>
  lobbyFetch(`/api/availability?${new URLSearchParams(params).toString()}`);

export const getRates = (roomTypeId, params) =>
  lobbyFetch(`/api/rates/${roomTypeId}?${new URLSearchParams(params).toString()}`);

export const createReservation = (payload) =>
  lobbyFetch(`/api/reservations`, { method: 'POST', body: JSON.stringify(payload) });

export const updateReservation = (id, payload) =>
  lobbyFetch(`/api/reservations/${id}`, { method: 'PATCH', body: JSON.stringify(payload) });
