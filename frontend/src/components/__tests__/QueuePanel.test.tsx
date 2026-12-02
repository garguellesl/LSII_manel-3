import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AuthContext } from '../../auth/AuthContext';
import type { AuthValue } from '../../auth/AuthContext';
import { QueueProvider } from '../QueueProvider';
import { QueuePanel } from '../QueuePanel';
import { useQueue } from '../../queueContext';

const guest: AuthValue = {
  status: 'anonymous',
  user: null,
  error: null,
  refresh: jest.fn(),
  signIn: jest.fn(),
  signUp: jest.fn(),
  signOut: jest.fn(),
  updateUser: jest.fn(),
};

function Adders() {
  const queue = useQueue();
  return (
    <>
      <button type="button" onClick={() => queue.add({ videoId: 1, title: 'Primero', thumbnailUrl: null })}>
        añadir primero
      </button>
      <button type="button" onClick={() => queue.add({ videoId: 2, title: 'Segundo', thumbnailUrl: null })}>
        añadir segundo
      </button>
    </>
  );
}

function Opened() {
  const location = useLocation();
  const autoAdvance = Boolean((location.state as { autoAdvance?: boolean } | null)?.autoAdvance);
  return <p>{`Abierto ${location.pathname} ${autoAdvance ? 'con autoplay' : 'sin autoplay'}`}</p>;
}

function renderPanel() {
  return render(
    <AuthContext.Provider value={guest}>
      <MemoryRouter initialEntries={['/']}>
        <QueueProvider>
          <Adders />
          <QueuePanel />
          <Routes>
            <Route path="/videos/:id" element={<Opened />} />
            <Route path="*" element={<p>inicio</p>} />
          </Routes>
        </QueueProvider>
      </MemoryRouter>
    </AuthContext.Provider>
  );
}

describe('QueuePanel', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    window.localStorage.clear();
  });

  it('offers no play action while the queue is empty', () => {
    renderPanel();
    expect(screen.getByText('La cola está vacía.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Reproducir cola' })).not.toBeInTheDocument();
  });

  it('plays the first queued video with autoplay and removes it from the queue', () => {
    renderPanel();
    fireEvent.click(screen.getByRole('button', { name: 'añadir primero' }));
    fireEvent.click(screen.getByRole('button', { name: 'añadir segundo' }));

    fireEvent.click(screen.getByRole('button', { name: 'Reproducir cola' }));

    expect(screen.getByText('Abierto /videos/1 con autoplay')).toBeInTheDocument();
    const list = screen.getByRole('list');
    const items = within(list).getAllByRole('listitem');
    expect(items).toHaveLength(1);
    expect(within(items[0]).getByRole('link', { name: 'Segundo' })).toHaveAttribute('href', '/videos/2');
  });
});
