import { act, fireEvent, render } from '@testing-library/react';
import { StrictMode } from 'react';
import { PartyEffects } from '../PartyEffects';

describe('PartyEffects', () => {
  const originalMatchMedia = window.matchMedia;
  const originalAnimate = Element.prototype.animate;
  beforeEach(() => {
    jest.useFakeTimers();
  });
  afterEach(() => {
    jest.useRealTimers();
    window.matchMedia = originalMatchMedia;
    Element.prototype.animate = originalAnimate;
    jest.restoreAllMocks();
  });

  it('places bounded temporary bursts at pointer coordinates and cleans up after leaving', () => {
    const { unmount } = render(
      <StrictMode>
        <PartyEffects />
      </StrictMode>
    );
    const action = jest.fn();
    const button = document.createElement('button');
    document.body.append(button);
    button.addEventListener('click', action);
    fireEvent.click(button, { detail: 1, clientX: 120, clientY: 80 });
    expect(action).toHaveBeenCalledTimes(1);
    expect(document.querySelector('.party-burst')).toHaveStyle({ left: '120px', top: '80px' });
    expect(document.querySelectorAll('.party-burst span')).toHaveLength(20);
    for (let i = 0; i < 20; i++) fireEvent.click(button, { detail: 1, clientX: i, clientY: i });
    expect(document.querySelectorAll('.party-burst')).toHaveLength(8);
    expect(jest.getTimerCount()).toBe(8);
    act(() => {
      jest.advanceTimersByTime(900);
    });
    expect(document.querySelectorAll('.party-burst')).toHaveLength(0);
    fireEvent.click(button, { detail: 1 });
    unmount();
    expect(jest.getTimerCount()).toBe(0);
    expect(document.documentElement).not.toHaveAttribute('data-party');
    fireEvent.click(button, { detail: 1 });
    expect(jest.getTimerCount()).toBe(0);
    button.remove();
  });

  it('ignores keyboard clicks which have no pointer location', () => {
    const { unmount } = render(<PartyEffects />);
    fireEvent.click(document.body, { detail: 0 });
    expect(document.querySelector('.party-burst')).toBeNull();
    unmount();
  });

  it('changes trajectories and cancels animation when reduced motion changes or the party ends', () => {
    const animations: { cancel: jest.Mock; onfinish: (() => void) | null }[] = [];
    const animate = jest.fn(() => {
      const animation = { cancel: jest.fn(), onfinish: null as (() => void) | null };
      animations.push(animation);
      return animation;
    });
    Element.prototype.animate = animate as unknown as typeof Element.prototype.animate;
    const media = { matches: false, addEventListener: jest.fn(), removeEventListener: jest.fn() };
    window.matchMedia = jest.fn().mockReturnValue(media);
    const { unmount } = render(<PartyEffects />);
    expect(animate).toHaveBeenCalledTimes(4);
    act(() => {
      animations[0].onfinish?.();
    });
    expect(animate).toHaveBeenCalledTimes(5);
    expect(animations[0].cancel).toHaveBeenCalled();
    media.matches = true;
    act(() => {
      media.addEventListener.mock.calls[0][1]();
    });
    expect(animations.every((animation) => animation.cancel.mock.calls.length > 0)).toBe(true);
    expect(animate).toHaveBeenCalledTimes(5);
    media.matches = false;
    act(() => {
      media.addEventListener.mock.calls[0][1]();
    });
    expect(animate).toHaveBeenCalledTimes(9);
    unmount();
    expect(animations.every((animation) => animation.cancel.mock.calls.length > 0)).toBe(true);
    expect(media.removeEventListener).toHaveBeenCalledWith('change', media.addEventListener.mock.calls[0][1]);
  });
});
