const BASE_URL = import.meta.env.VITE_API_URL || '/api';
const TOKEN_KEY = 'sweety_token';

let onSessionExpired = () => {};

export const setSessionExpiredHandler = (handler) => {
  onSessionExpired = handler;
};

export const getToken = () => localStorage.getItem(TOKEN_KEY);

export const setToken = (token) => {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
};

export class RequestError extends Error {
  constructor(message, status, field) {
    super(message);
    this.status = status;
    this.field = field;
  }
}

async function request(path, { method = 'GET', body } = {}) {
  const token = getToken();
  let res;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        // the server needs this to know what "today" is for the user
        'X-Timezone': Intl.DateTimeFormat().resolvedOptions().timeZone,
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new RequestError('Could not reach the server. Check your connection and try again.');
  }

  if (res.status === 204) return null;
  let data;
  try {
    data = await res.json();
  } catch {
    throw new RequestError(
      'The server returned an invalid response. Check your API URL and try again.',
      res.status
    );
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new RequestError(
      'The server returned an invalid response. Check your API URL and try again.',
      res.status
    );
  }
  if (!res.ok) {
    if (res.status === 401 && token) onSessionExpired();
    throw new RequestError(
      data.message || 'Something went wrong. Please try again.',
      res.status,
      data.field
    );
  }
  return data;
}

export const register = (details) => request('/auth/register', { method: 'POST', body: details });
export const login = (details) => request('/auth/login', { method: 'POST', body: details });
export const getMe = () => request('/auth/me');

export const getReadings = (page, limit = 20) => request(`/readings?page=${page}&limit=${limit}`);
export const createReading = (reading) => request('/readings', { method: 'POST', body: reading });
export const updateReading = (id, reading) =>
  request(`/readings/${id}`, { method: 'PUT', body: reading });
export const deleteReading = (id) => request(`/readings/${id}`, { method: 'DELETE' });

export const getReport = (type, date) => request(`/reports/${type}?date=${date}`);
