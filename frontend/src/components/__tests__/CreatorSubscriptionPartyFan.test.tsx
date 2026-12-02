import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext } from '../../auth/AuthContext';
import type { AuthValue } from '../../auth/AuthContext';
import { PartyContext } from '../../partyContext';
import { subscriptionClient } from '../../utils/subscriptionClient';
import { CreatorSubscription } from '../CreatorSubscription';

jest.mock('../../utils/subscriptionClient', () => ({
  subscriptionClient: { state: jest.fn(), setSubscribed: jest.fn() },
}));

const api = jest.mocked(subscriptionClient);
const auth: AuthValue = {
  status: 'authenticated',
  error: null,
  user: {
    id: 1,
    accountName: 'ada',
    email: 'ada@example.test',
    firstName: 'Ada',
    lastName: 'Lovelace',
    createdAt: '',
    displayName: 'Ada',
    description: null,
    avatarUrl: null,
  },
  refresh: jest.fn(),
  signIn: jest.fn(),
  signUp: jest.fn(),
  signOut: jest.fn(),
  updateUser: jest.fn(),
};

function renderControl(partyEnabled: boolean) {
  return render(
    <MemoryRouter>
      <AuthContext.Provider value={auth}>
        <PartyContext.Provider
          value={{
            enabled: partyEnabled,
            generation: 1,
            started: 0,
            video: null,
            toggle: jest.fn(),
            start: jest.fn(),
            consume: jest.fn(),
          }}
        >
          <CreatorSubscription creatorId={2} />
        </PartyContext.Provider>
      </AuthContext.Provider>
    </MemoryRouter>
  );
}

describe('CreatorSubscription party fan', () => {
  const originalMatchMedia = window.matchMedia;

  beforeEach(() => {
    jest.resetAllMocks();
    api.setSubscribed.mockResolvedValue(undefined);
  });

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
  });

  it('blows the cursor away when a subscription is cancelled in party mode, without blocking the action', async () => {
    api.state.mockResolvedValue({ subscribed: true });
    renderControl(true);

    const cancel = await screen.findByRole('button', { name: 'Cancelar suscripción' });
    expect(document.querySelector('.party-fan')).toBeNull();

    fireEvent.click(cancel);

    const fan = document.querySelector('.party-fan');
    expect(fan).not.toBeNull();
    expect(fan).toHaveAttribute('aria-hidden', 'true');
    expect(api.setSubscribed).toHaveBeenCalledWith(2, false, expect.any(AbortSignal));
    await waitFor(() => expect(document.querySelector('.party-fan')).toBeNull(), { timeout: 3000 });
  });

  it('does not show the fan when subscribing', async () => {
    api.state.mockResolvedValue({ subscribed: false });
    renderControl(true);

    fireEvent.click(await screen.findByRole('button', { name: 'Suscribirme', exact: true }));

    expect(api.setSubscribed).toHaveBeenCalledWith(2, true, expect.any(AbortSignal));
    expect(document.querySelector('.party-fan')).toBeNull();
  });

  it('does not show the fan outside party mode', async () => {
    api.state.mockResolvedValue({ subscribed: true });
    renderControl(false);

    fireEvent.click(await screen.findByRole('button', { name: 'Cancelar suscripción' }));

    expect(api.setSubscribed).toHaveBeenCalled();
    expect(document.querySelector('.party-fan')).toBeNull();
  });

  it('does not show the fan for visitors who prefer reduced motion', async () => {
    window.matchMedia = jest.fn().mockReturnValue({ matches: true }) as unknown as typeof window.matchMedia;
    api.state.mockResolvedValue({ subscribed: true });
    renderControl(true);

    fireEvent.click(await screen.findByRole('button', { name: 'Cancelar suscripción' }));

    expect(api.setSubscribed).toHaveBeenCalled();
    expect(document.querySelector('.party-fan')).toBeNull();
  });
});
