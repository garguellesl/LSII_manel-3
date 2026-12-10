import { act, fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { PartyVolumeControl } from '../PartyVolumeControl';

function setup(reduced = false) {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    value: jest.fn(() => ({ matches: reduced, addEventListener: jest.fn(), removeEventListener: jest.fn() })),
  });
  const media = createRef<HTMLVideoElement>();
  const view = render(
    <>
      <video ref={media} />
      <PartyVolumeControl media={media} />
    </>
  );
  fireEvent.click(screen.getByRole('button', { name: 'Volumen' }));
  const button = screen.getByRole('button', { name: 'Mantén pulsado y suelta para lanzar' });
  return { ...view, media: media.current!, button };
}

const advance = (ms: number) => act(() => jest.advanceTimersByTime(ms));

describe('PartyVolumeControl', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    // jsdom does not implement pointer events or capture.
    Object.defineProperty(window, 'PointerEvent', { configurable: true, value: MouseEvent });
  });
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('charges from zero, adjusts real audio live, then lands at 50% after a 2.5s hold', () => {
    const { media, button, container } = setup();
    act(() => {
      media.volume = 0.8;
      media.muted = true;
    });
    fireEvent.pointerDown(button, { button: 0 });
    expect(media.volume).toBe(0);
    expect(media.muted).toBe(false);
    advance(1250);
    expect(media.volume).toBeCloseTo(0.25, 2);
    advance(1250);
    fireEvent.pointerUp(button);
    expect(media.volume).toBe(0.5);
    expect(screen.getByText('50%')).toBeInTheDocument();
    expect(container.querySelector('.party-volume')).toHaveAttribute('data-phase', 'flying');
    advance(700);
    expect(container.querySelector('.party-volume')).toHaveAttribute('data-phase', 'idle');
    expect(container.querySelector('.party-volume-ball')).toHaveAttribute('cx', '154');
    expect(media.volume).toBe(0.5);
  });

  it('caps at 100% and 75 degrees while held, and a new hold lowers the volume', () => {
    const { media, button, container } = setup();
    fireEvent.pointerDown(button, { button: 0 });
    advance(6000);
    expect(media.volume).toBe(1);
    expect(container.querySelector('.party-volume-arm')).toHaveAttribute('transform', 'rotate(-75 26 104)');
    fireEvent.pointerUp(button);
    advance(700);
    fireEvent.pointerDown(button, { button: 0 });
    advance(1000);
    fireEvent.pointerUp(button);
    expect(media.volume).toBe(0.2);
    advance(700);
    expect(media.volume).toBe(0.2);
  });

  it('restarts safely during a flight and ignores a secondary mouse button', () => {
    const { media, button } = setup();
    fireEvent.pointerDown(button, { button: 2 });
    advance(1000);
    expect(media.volume).toBe(1);
    fireEvent.pointerDown(button, { button: 0 });
    advance(3000);
    fireEvent.pointerUp(button);
    advance(200);
    fireEvent.pointerDown(button, { button: 0 });
    advance(500);
    fireEvent.pointerUp(button);
    advance(700);
    expect(media.volume).toBe(0.1);
  });

  it.each(['pointerCancel', 'lostPointerCapture', 'blur', 'escape', 'hidden', 'windowBlur'])(
    'cancels on %s without launching or continuing to change audio',
    (event) => {
      const { media, button, container } = setup();
      fireEvent.pointerDown(button, { button: 0 });
      advance(1200);
      if (event === 'pointerCancel') fireEvent.pointerCancel(button);
      if (event === 'lostPointerCapture') fireEvent.lostPointerCapture(button);
      if (event === 'blur') fireEvent.blur(button);
      if (event === 'escape') fireEvent.keyDown(button, { key: 'Escape' });
      if (event === 'windowBlur') fireEvent.blur(window);
      if (event === 'hidden') {
        const hidden = jest.spyOn(document, 'hidden', 'get').mockReturnValue(true);
        fireEvent(document, new Event('visibilitychange'));
        hidden.mockRestore();
      }
      const value = media.volume;
      advance(6000);
      fireEvent.pointerUp(button);
      expect(media.volume).toBe(value);
      expect(container.querySelector('.party-volume')).toHaveAttribute('data-phase', 'idle');
    }
  );

  it('supports keyboard holds, ignores repeats and offers immediate arrow/Home/End and mute controls', () => {
    const { media, button } = setup();
    fireEvent.keyDown(button, { key: ' ' });
    advance(1000);
    fireEvent.keyDown(button, { key: ' ', repeat: true });
    advance(1500);
    fireEvent.keyUp(button, { key: ' ' });
    expect(media.volume).toBe(0.5);
    fireEvent.keyDown(button, { key: 'ArrowDown' });
    expect(media.volume).toBe(0.45);
    fireEvent.keyDown(button, { key: 'End' });
    expect(media.volume).toBe(1);
    fireEvent.keyDown(button, { key: 'Home' });
    expect(media.volume).toBe(0);
    fireEvent.keyDown(button, { key: 'ArrowUp' });
    expect(media.volume).toBe(0.05);
    fireEvent.click(screen.getByRole('button', { name: 'Silenciar' }));
    expect(media.muted).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Activar sonido' }));
    expect(media.muted).toBe(false);
    fireEvent.keyDown(button, { key: 'Enter' });
    advance(500);
    fireEvent.keyUp(button, { key: 'Enter' });
    expect(media.volume).toBe(0.1);
  });

  it('reflects external volume changes and skips flight with reduced motion', () => {
    const { media, button, container } = setup(true);
    act(() => {
      media.volume = 0.3;
    });
    fireEvent.volumeChange(media);
    expect(screen.getByText('30%')).toBeInTheDocument();
    fireEvent.pointerDown(button, { button: 0, pointerType: 'touch' });
    advance(2500);
    fireEvent.pointerUp(button, { pointerType: 'touch' });
    expect(media.volume).toBe(0.5);
    expect(container.querySelector('.party-volume')).toHaveAttribute('data-phase', 'idle');
    expect(container.querySelector('.party-volume-ball')).toHaveAttribute('cx', '154');
  });

  it('cancels on unmount and never changes the detached media again', () => {
    const { media, button, unmount } = setup();
    fireEvent.pointerDown(button, { button: 0 });
    advance(1000);
    unmount();
    const value = media.volume;
    advance(6000);
    expect(media.volume).toBe(value);
    expect(jest.getTimerCount()).toBe(0);
  });
});
