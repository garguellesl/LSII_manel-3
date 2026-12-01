import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { AuthContext } from '../../auth/AuthContext';
import type { AuthValue } from '../../auth/AuthContext';
import { QueueProvider } from '../QueueProvider';
import { useQueue } from '../../queueContext';
import { QUEUE_STORAGE_KEY } from '../../utils/queueStorage';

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
const user: AuthValue = {
  ...guest,
  status: 'authenticated',
  user: {
    id: 1,
    accountName: 'test',
    email: 'user@example.test',
    firstName: 'Test',
    lastName: 'User',
    createdAt: '2026-01-01',
    displayName: 'Test',
    description: null,
    avatarUrl: null,
  },
};
const otherUser: AuthValue = { ...user, user: { ...user.user!, id: 2 } };

function Controls() {
  const queue = useQueue();
  const [lastAdvanced, setLastAdvanced] = useState('(none)');
  return (
    <>
      <output aria-label="Items">{queue.items.map((item) => item.title).join(',')}</output>
      <output aria-label="Advanced">{lastAdvanced}</output>
      <button onClick={() => queue.add({ videoId: 1, title: 'One', thumbnailUrl: null })}>Add One</button>
      <button onClick={() => queue.add({ videoId: 2, title: 'Two', thumbnailUrl: null })}>Add Two</button>
      <button onClick={() => queue.add({ videoId: 3, title: 'Three', thumbnailUrl: null })}>Add Three</button>
      <button onClick={() => queue.remove(2)}>Remove Two</button>
      <button onClick={() => queue.move(2, 'up')}>Move Two up</button>
      <button onClick={() => queue.move(2, 'down')}>Move Two down</button>
      <button onClick={() => queue.clear()}>Clear</button>
      <button onClick={() => setLastAdvanced(queue.advance()?.title ?? 'null')}>Advance</button>
      <button
        onClick={() => {
          // Both calls happen in the same tick, before React has a chance to re-render between
          // them — simulates a native "ended" event firing twice for the same completion.
          const first = queue.advance();
          const second = queue.advance();
          setLastAdvanced(`${first?.title ?? 'null'},${second?.title ?? 'null'}`);
        }}
      >
        Advance Twice Synchronously
      </button>
    </>
  );
}

function Root({ auth = guest }: { auth?: AuthValue }) {
  return (
    <AuthContext.Provider value={auth}>
      <QueueProvider>
        <Controls />
      </QueueProvider>
    </AuthContext.Provider>
  );
}

describe('QueueProvider reducer', () => {
  beforeEach(() => window.sessionStorage.clear());

  it('adds items, ignoring a duplicate add', () => {
    render(<Root auth={user} />);
    fireEvent.click(screen.getByRole('button', { name: 'Add One' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add Two' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add One' }));
    expect(screen.getByLabelText('Items')).toHaveTextContent('One,Two');
  });

  it('removes an item, preserving the remaining order', () => {
    render(<Root auth={user} />);
    fireEvent.click(screen.getByRole('button', { name: 'Add One' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add Two' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add Three' }));
    fireEvent.click(screen.getByRole('button', { name: 'Remove Two' }));
    expect(screen.getByLabelText('Items')).toHaveTextContent('One,Three');
  });

  it('moves an item up and down, with no-op at the boundaries', () => {
    render(<Root auth={user} />);
    fireEvent.click(screen.getByRole('button', { name: 'Add One' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add Two' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add Three' }));

    fireEvent.click(screen.getByRole('button', { name: 'Move Two up' }));
    expect(screen.getByLabelText('Items')).toHaveTextContent('Two,One,Three');
    fireEvent.click(screen.getByRole('button', { name: 'Move Two up' }));
    expect(screen.getByLabelText('Items')).toHaveTextContent('Two,One,Three');

    fireEvent.click(screen.getByRole('button', { name: 'Move Two down' }));
    fireEvent.click(screen.getByRole('button', { name: 'Move Two down' }));
    expect(screen.getByLabelText('Items')).toHaveTextContent('One,Three,Two');
    fireEvent.click(screen.getByRole('button', { name: 'Move Two down' }));
    expect(screen.getByLabelText('Items')).toHaveTextContent('One,Three,Two');
  });

  it('clears every item, producing an empty queue', () => {
    render(<Root auth={user} />);
    fireEvent.click(screen.getByRole('button', { name: 'Add One' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add Two' }));
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.getByLabelText('Items')).toHaveTextContent('');
  });

  it('advance dequeues the front item and returns null once the queue is empty', () => {
    render(<Root auth={user} />);
    fireEvent.click(screen.getByRole('button', { name: 'Add One' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add Two' }));

    fireEvent.click(screen.getByRole('button', { name: 'Advance' }));
    expect(screen.getByLabelText('Advanced')).toHaveTextContent('One');
    expect(screen.getByLabelText('Items')).toHaveTextContent('Two');

    fireEvent.click(screen.getByRole('button', { name: 'Advance' }));
    expect(screen.getByLabelText('Advanced')).toHaveTextContent('Two');
    expect(screen.getByLabelText('Items')).toHaveTextContent('');

    fireEvent.click(screen.getByRole('button', { name: 'Advance' }));
    expect(screen.getByLabelText('Advanced')).toHaveTextContent('null');
  });

  it('never returns the same item twice when advance is called twice in the same tick', () => {
    render(<Root auth={user} />);
    fireEvent.click(screen.getByRole('button', { name: 'Add One' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add Two' }));

    fireEvent.click(screen.getByRole('button', { name: 'Advance Twice Synchronously' }));
    expect(screen.getByLabelText('Advanced')).toHaveTextContent('One,Two');
    expect(screen.getByLabelText('Items')).toHaveTextContent('');
  });
});

describe('QueueProvider identity and persistence', () => {
  beforeEach(() => window.sessionStorage.clear());

  it('reload keeps the queue: a fresh mount resolving back to the same identity reads it from sessionStorage', () => {
    const { unmount } = render(<Root auth={user} />);
    fireEvent.click(screen.getByRole('button', { name: 'Add One' }));
    expect(screen.getByLabelText('Items')).toHaveTextContent('One');
    unmount();

    render(<Root auth={user} />);
    expect(screen.getByLabelText('Items')).toHaveTextContent('One');
  });

  it('switching to a different known account clears the queue', () => {
    const { rerender } = render(<Root auth={user} />);
    fireEvent.click(screen.getByRole('button', { name: 'Add One' }));
    expect(screen.getByLabelText('Items')).toHaveTextContent('One');

    rerender(<Root auth={otherUser} />);
    expect(screen.getByLabelText('Items')).toHaveTextContent('');
  });

  it('logging out clears the queue', () => {
    const { rerender } = render(<Root auth={user} />);
    fireEvent.click(screen.getByRole('button', { name: 'Add One' }));
    expect(screen.getByLabelText('Items')).toHaveTextContent('One');

    rerender(<Root auth={guest} />);
    expect(screen.getByLabelText('Items')).toHaveTextContent('');
  });

  it('a transient "checking" status never clears the queue for the same account', () => {
    const { rerender } = render(<Root auth={user} />);
    fireEvent.click(screen.getByRole('button', { name: 'Add One' }));
    rerender(<Root auth={{ ...guest, status: 'loading' }} />);
    rerender(<Root auth={{ ...guest, status: 'error', error: 'offline' }} />);
    rerender(<Root auth={user} />);
    expect(screen.getByLabelText('Items')).toHaveTextContent('One');
  });

  it('after clearing on logout, sessionStorage no longer resurrects the previous queue on reload', () => {
    const first = render(<Root auth={user} />);
    fireEvent.click(screen.getByRole('button', { name: 'Add One' }));
    first.rerender(<Root auth={guest} />);
    first.unmount();

    const second = render(<Root auth={guest} />);
    expect(screen.getByLabelText('Items')).toHaveTextContent('');
    second.unmount();

    render(<Root auth={user} />);
    expect(screen.getByLabelText('Items')).toHaveTextContent('');
  });

  it('a storage write failure keeps the queue working in memory for the current tab', () => {
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('denied');
    });
    render(<Root auth={user} />);
    fireEvent.click(screen.getByRole('button', { name: 'Add One' }));
    expect(screen.getByLabelText('Items')).toHaveTextContent('One');
    jest.restoreAllMocks();
  });

  it('a storage read failure starts an empty, working queue instead of crashing', () => {
    jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied');
    });
    render(<Root auth={user} />);
    expect(screen.getByLabelText('Items')).toHaveTextContent('');
    jest.restoreAllMocks();
    fireEvent.click(screen.getByRole('button', { name: 'Add One' }));
    expect(screen.getByLabelText('Items')).toHaveTextContent('One');
  });

  it('persists the owner id alongside the items in sessionStorage', () => {
    render(<Root auth={user} />);
    fireEvent.click(screen.getByRole('button', { name: 'Add One' }));
    const stored = JSON.parse(window.sessionStorage.getItem(QUEUE_STORAGE_KEY) ?? 'null');
    expect(stored).toEqual({ ownerId: 'account:1', items: [{ videoId: 1, title: 'One', thumbnailUrl: null }] });
  });
});
