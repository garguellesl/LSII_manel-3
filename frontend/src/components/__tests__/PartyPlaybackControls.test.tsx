import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { PlaybackProvider } from '../PlaybackProvider';
import { PartyContext } from '../../partyContext';
import { usePlayback } from '../../playbackContext';

jest.mock('../../utils/videoClient', () => ({
  newPlayId: () => 'test-play',
  videoClient: { recordPlay: jest.fn().mockResolvedValue(undefined) },
}));

function Fixture() {
  const playback = usePlayback();
  return (
    <>
      <button onClick={() => playback.open({ id: 1, title: 'First', src: '/first.mp4', poster: undefined })}>
        Open first
      </button>
      <button onClick={() => playback.open({ id: 2, title: 'Second', src: '/second.mp4', poster: undefined })}>
        Open second
      </button>
    </>
  );
}

function app(enabled = true, interrupted = false) {
  return (
    <MemoryRouter>
      <PartyContext.Provider
        value={{
          enabled,
          generation: 1,
          started: interrupted ? 2 : 0,
          video: interrupted ? { id: 16, title: 'Rick Roll', videoUrl: '/media/16.mp4' } : null,
          toggle: jest.fn(),
          start: jest.fn(),
          consume: jest.fn(),
        }}
      >
        <PlaybackProvider>
          <Fixture />
        </PlaybackProvider>
      </PartyContext.Provider>
    </MemoryRouter>
  );
}

describe('Party playback controls integration', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
    Object.defineProperty(window, 'PointerEvent', { configurable: true, value: MouseEvent });
  });
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('only replaces controls in fiesta and preserves the same media, time and final volume when returning to normal', () => {
    const view = render(app(false));
    fireEvent.click(screen.getByText('Open first'));
    const media = view.container.querySelector('video')!;
    expect(media).toHaveAttribute('controls');
    expect(screen.queryByRole('button', { name: 'Volumen' })).toBeNull();
    media.currentTime = 42;
    view.rerender(app());
    expect(media).not.toHaveAttribute('controls');
    fireEvent.click(screen.getByRole('button', { name: 'Volumen' }));
    const charge = screen.getByRole('button', { name: 'Mantén pulsado y suelta para lanzar' });
    fireEvent.pointerDown(charge, { button: 0 });
    act(() => jest.advanceTimersByTime(2500));
    fireEvent.pointerUp(charge);
    expect(media.volume).toBe(0.5);
    view.rerender(app(false));
    act(() => jest.advanceTimersByTime(6000));
    expect(view.container.querySelector('video')).toBe(media);
    expect(media).toHaveAttribute('controls');
    expect(media.currentTime).toBe(42);
    expect(media.volume).toBe(0.5);
    expect(screen.queryByRole('button', { name: 'Volumen' })).toBeNull();
  });

  it.each(['source', 'mode', 'interlude'])('stops a running charge on %s changes', (change) => {
    const view = render(app());
    fireEvent.click(screen.getByText('Open first'));
    const media = view.container.querySelector('video')!;
    fireEvent.click(screen.getByRole('button', { name: 'Volumen' }));
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Mantén pulsado y suelta para lanzar' }), { button: 0 });
    act(() => jest.advanceTimersByTime(1000));
    const volume = media.volume;
    if (change === 'source') fireEvent.click(screen.getByText('Open second'));
    if (change === 'mode') view.rerender(app(false));
    if (change === 'interlude') view.rerender(app(true, true));
    act(() => jest.advanceTimersByTime(6000));
    expect(media.volume).toBe(volume);
    expect(view.container.querySelector('video')).toBe(media);
    if (change === 'source') expect(media).toHaveAttribute('src', '/second.mp4');
    if (change === 'interlude') {
      expect(media.parentElement).toHaveAttribute('hidden');
      expect(media.parentElement).toHaveAttribute('inert');
      expect(screen.queryByRole('button', { name: 'Volumen' })).toBeNull();
      view.rerender(app());
      expect(media.parentElement).not.toHaveAttribute('hidden');
      expect(screen.getByRole('button', { name: 'Volumen' })).toBeInTheDocument();
    }
  });
});
