import { act, fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { PartyPlayerControls } from '../PartyPlayerControls';

function setup() {
  const media = createRef<HTMLVideoElement>();
  const toggle = jest.fn();
  const view = render(
    <div>
      <video ref={media} />
      <PartyPlayerControls media={media} playing={false} onTogglePlay={toggle} />
    </div>
  );
  return { ...view, media: media.current!, toggle };
}

describe('PartyPlayerControls', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    Reflect.deleteProperty(document, 'fullscreenElement');
    Reflect.deleteProperty(document, 'exitFullscreen');
    Reflect.deleteProperty(HTMLElement.prototype, 'requestFullscreen');
  });

  it('keeps transport usable, disables seeking until metadata, then follows time and seeks the real video', () => {
    const { media, toggle } = setup();
    fireEvent.click(screen.getByRole('button', { name: 'Reproducir' }));
    expect(toggle).toHaveBeenCalledTimes(1);
    const seek = screen.getByRole('slider', { name: 'Posición del vídeo' });
    expect(seek).toBeDisabled();
    Object.defineProperty(media, 'duration', { configurable: true, value: 120 });
    media.currentTime = 30;
    fireEvent.loadedMetadata(media);
    expect(seek).toBeEnabled();
    expect(seek).toHaveValue('30');
    expect(seek).toHaveAttribute('aria-valuetext', '0:30 / 2:00');
    fireEvent.change(seek, { target: { value: '80' } });
    expect(media.currentTime).toBe(80);
    media.currentTime = 90;
    fireEvent.timeUpdate(media);
    expect(seek).toHaveValue('90');
    Object.defineProperty(media, 'duration', { configurable: true, value: Infinity });
    fireEvent.durationChange(media);
    expect(seek).toBeDisabled();
  });

  it('requests fullscreen on the shell to include volume, follows exit and cleans up on unmount', async () => {
    const enter = jest.fn().mockResolvedValue(undefined);
    const exit = jest.fn().mockResolvedValue(undefined);
    Object.defineProperty(HTMLElement.prototype, 'requestFullscreen', { configurable: true, value: enter });
    Object.defineProperty(document, 'exitFullscreen', { configurable: true, value: exit });
    const { media, unmount } = setup();
    fireEvent.click(screen.getByRole('button', { name: 'Pantalla completa' }));
    expect(enter).toHaveBeenCalledTimes(1);
    expect(enter.mock.instances[0]).toBe(media.parentElement);
    Object.defineProperty(document, 'fullscreenElement', { configurable: true, value: media.parentElement });
    fireEvent(document, new Event('fullscreenchange'));
    fireEvent.click(screen.getByRole('button', { name: 'Salir de pantalla completa' }));
    expect(exit).toHaveBeenCalledTimes(1);
    unmount();
    expect(exit).toHaveBeenCalledTimes(2);
  });

  it('shows a fullscreen failure and still allows playback', async () => {
    Object.defineProperty(HTMLElement.prototype, 'requestFullscreen', {
      configurable: true,
      value: jest.fn().mockRejectedValue(new Error('blocked')),
    });
    const { toggle } = setup();
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Pantalla completa' })));
    expect(screen.getByRole('alert')).toHaveTextContent('No se ha podido activar la pantalla completa.');
    fireEvent.click(screen.getByRole('button', { name: 'Reproducir' }));
    expect(toggle).toHaveBeenCalledTimes(1);
  });
});
