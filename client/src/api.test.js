import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as api from './api';

function jsonResponse(data, status = 200) {
  return {
    status,
    ok: status >= 200 && status < 300,
    json: vi.fn().mockResolvedValue(data),
  };
}

describe('API client', () => {
  let fetchMock;

  beforeEach(() => {
    api.setToken('test-token');
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    api.setToken(null);
    api.setSessionExpiredHandler(() => {});
    vi.unstubAllGlobals();
  });

  it('uses the API paths, methods, payloads, and authentication header', async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ user: {}, token: 'new-token' }))
      .mockResolvedValueOnce(jsonResponse({ user: {}, token: 'new-token' }))
      .mockResolvedValueOnce(jsonResponse({ user: {} }))
      .mockResolvedValueOnce(jsonResponse({ readings: [] }))
      .mockResolvedValueOnce(jsonResponse({ reading: {} }, 201))
      .mockResolvedValueOnce(jsonResponse({ reading: {} }))
      .mockResolvedValueOnce({ status: 204, ok: true, json: vi.fn() })
      .mockResolvedValueOnce(jsonResponse({ readings: [] }));

    await api.register({ name: 'Asha', email: 'asha@example.com', password: 'password123' });
    await api.login({ email: 'asha@example.com', password: 'password123' });
    await api.getMe();
    await api.getReadings(2, 10);
    await api.createReading({ date: '2026-10-15', slot: 'morning', value: 95 });
    await api.updateReading('reading-id', {
      date: '2026-10-15',
      slot: 'after_lunch',
      value: 140,
    });
    expect(await api.deleteReading('reading-id')).toBeNull();
    await api.getReport('monthly', '2026-10-15');

    expect(
      fetchMock.mock.calls.map(([url, options]) => [
        url,
        options.method,
        options.body,
        options.headers.Authorization,
      ])
    ).toEqual([
      [
        '/api/auth/register',
        'POST',
        JSON.stringify({ name: 'Asha', email: 'asha@example.com', password: 'password123' }),
        'Bearer test-token',
      ],
      [
        '/api/auth/login',
        'POST',
        JSON.stringify({ email: 'asha@example.com', password: 'password123' }),
        'Bearer test-token',
      ],
      ['/api/auth/me', 'GET', undefined, 'Bearer test-token'],
      ['/api/readings?page=2&limit=10', 'GET', undefined, 'Bearer test-token'],
      [
        '/api/readings',
        'POST',
        JSON.stringify({ date: '2026-10-15', slot: 'morning', value: 95 }),
        'Bearer test-token',
      ],
      [
        '/api/readings/reading-id',
        'PUT',
        JSON.stringify({ date: '2026-10-15', slot: 'after_lunch', value: 140 }),
        'Bearer test-token',
      ],
      ['/api/readings/reading-id', 'DELETE', undefined, 'Bearer test-token'],
      ['/api/reports/monthly?date=2026-10-15', 'GET', undefined, 'Bearer test-token'],
    ]);
  });

  it('rejects a successful response that is not valid JSON', async () => {
    fetchMock.mockResolvedValue({
      status: 200,
      ok: true,
      json: vi.fn().mockRejectedValue(new SyntaxError('Unexpected token')),
    });

    const error = await api.getMe().catch((err) => err);
    expect(error).toBeInstanceOf(api.RequestError);
    expect(error.status).toBe(200);
    expect(error.message).toBe(
      'The server returned an invalid response. Check your API URL and try again.'
    );
  });

  it('expires the local session when the API returns 401', async () => {
    const onExpired = vi.fn();
    api.setSessionExpiredHandler(onExpired);
    fetchMock.mockResolvedValue(jsonResponse({ message: 'Session expired.' }, 401));

    const error = await api.getMe().catch((err) => err);
    expect(error).toBeInstanceOf(api.RequestError);
    expect(error.status).toBe(401);
    expect(error.message).toBe('Session expired.');
    expect(onExpired).toHaveBeenCalledOnce();
  });
});
