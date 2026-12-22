import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import App from '../App';
import * as api from '../api';
import { AuthProvider } from './AuthContext';

describe('authentication API startup', () => {
  beforeEach(() => {
    api.setToken('saved-token');
  });

  afterEach(() => {
    cleanup();
    api.setToken(null);
    api.setSessionExpiredHandler(() => {});
    vi.unstubAllGlobals();
  });

  it('shows a server connection error instead of hiding a failed session lookup', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')));

    render(
      <MemoryRouter>
        <AuthProvider>
          <App />
        </AuthProvider>
      </MemoryRouter>
    );

    const alert = await screen.findByText(
      'Could not reach the server. Check your connection and try again.'
    );
    expect(alert).toHaveAttribute('role', 'alert');
  });
});
