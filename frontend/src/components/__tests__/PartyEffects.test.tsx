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

  const typeSecret = (target: EventTarget = document.body, value = 'Tecnocampus') => {
    for (const key of value) fireEvent.keyDown(target as HTMLElement, { key });
  };

  it('toggles turbo with the secret and Escape, and removes it when leaving', () => {
    const { unmount } = render(
      <StrictMode>
        <PartyEffects />
      </StrictMode>
    );
    expect(document.documentElement).not.toHaveAttribute('data-party-turbo');
    typeSecret();
    expect(document.documentElement).toHaveAttribute('data-party-turbo', 'true');
    typeSecret(document.body, 'TECNOCAMPUS');
    expect(document.documentElement).not.toHaveAttribute('data-party-turbo');
    typeSecret();
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(document.documentElement).not.toHaveAttribute('data-party-turbo');
    typeSecret();
    unmount();
    expect(document.documentElement).not.toHaveAttribute('data-party-turbo');
    typeSecret();
    expect(document.documentElement).not.toHaveAttribute('data-party-turbo');
  });

  it.each(['input', 'textarea', 'select', 'contenteditable', 'textbox'])('ignores typing in %s', (kind) => {
    const { unmount } = render(<PartyEffects />);
    const field = document.createElement(['input', 'textarea', 'select'].includes(kind) ? kind : 'div');
    if (kind === 'contenteditable') field.setAttribute('contenteditable', 'true');
    if (kind === 'textbox') field.setAttribute('role', 'textbox');
    const target = kind === 'contenteditable' ? field.appendChild(document.createElement('span')) : field;
    document.body.append(field);
    typeSecret(target);
    expect(document.documentElement).not.toHaveAttribute('data-party-turbo');
    field.remove();
    unmount();
  });

  it('rejects stale, interrupted, composing, repeated and modified sequences', () => {
    render(<PartyEffects />);
    typeSecret(document.body, 'tecno');
    act(() => jest.advanceTimersByTime(2100));
    typeSecret(document.body, 'campus');
    expect(document.documentElement).not.toHaveAttribute('data-party-turbo');
    typeSecret(document.body, 'tecnoXcampus');
    expect(document.documentElement).not.toHaveAttribute('data-party-turbo');
    for (const extra of [
      { ctrlKey: true },
      { altKey: true },
      { metaKey: true },
      { isComposing: true },
      { repeat: true },
    ]) {
      for (const key of 'tecnocampus') fireEvent.keyDown(document.body, { key, ...extra });
      expect(document.documentElement).not.toHaveAttribute('data-party-turbo');
    }
    typeSecret(document.body, 'tecno');
    fireEvent.keyDown(document.body, { key: 'Shift' });
    typeSecret(document.body, 'Campus');
    expect(document.documentElement).toHaveAttribute('data-party-turbo', 'true');
  });

  it('keeps ambient effects bounded and randomizes position without adding timers', () => {
    const { unmount } = render(<PartyEffects />);
    expect(document.querySelectorAll('.party-firework')).toHaveLength(6);
    expect(document.querySelectorAll('.party-firework span')).toHaveLength(72);
    const first = document.querySelector('.party-firework') as HTMLElement;
    const original = first.style.left;
    jest.spyOn(Math, 'random').mockReturnValue(0.99);
    fireEvent.animationIteration(first);
    expect(first.style.left).not.toBe(original);
    expect(document.querySelectorAll('.party-firework')).toHaveLength(6);
    expect(jest.getTimerCount()).toBe(0);
    unmount();
    expect(document.querySelector('.party-fireworks')).toBeNull();
  });

  it('accelerates lava in turbo and respects reduced motion after activation', () => {
    const animate = jest.fn(() => ({ cancel: jest.fn(), onfinish: null }));
    Element.prototype.animate = animate as unknown as typeof Element.prototype.animate;
    const media = { matches: false, addEventListener: jest.fn(), removeEventListener: jest.fn() };
    window.matchMedia = jest.fn().mockReturnValue(media);
    render(<PartyEffects />);
    typeSecret();
    expect(animate).toHaveBeenCalledTimes(8);
    const options = (animate.mock.calls as unknown as [unknown, { duration: number }][]).slice(-4);
    expect(options.every(([, timing]) => timing.duration >= 300 && timing.duration <= 600)).toBe(true);
    media.matches = true;
    act(() => media.addEventListener.mock.calls[media.addEventListener.mock.calls.length - 1][1]());
    fireEvent.keyDown(document.body, { key: 'Escape' });
    typeSecret();
    expect(animate).toHaveBeenCalledTimes(8);
  });

  it('activates ProTube independently, multiplies particles and background bursts by ten, and switches levels', () => {
    const { unmount } = render(<PartyEffects />);
    typeSecret(document.body, 'ProTube');
    expect(document.documentElement).toHaveAttribute('data-party-extreme', 'true');
    expect(document.querySelectorAll('.party-firework')).toHaveLength(60);
    fireEvent.click(document.body, { detail: 1, clientX: 45, clientY: 60 });
    expect(document.querySelectorAll('.party-burst span')).toHaveLength(200);
    typeSecret();
    expect(document.documentElement).not.toHaveAttribute('data-party-extreme');
    expect(document.documentElement).toHaveAttribute('data-party-turbo', 'true');
    expect(document.querySelectorAll('.party-firework')).toHaveLength(6);
    act(() => jest.advanceTimersByTime(900));
    expect(document.querySelectorAll('.party-burst')).toHaveLength(0);
    typeSecret(document.body, 'protube');
    typeSecret(document.body, 'PROTUBE');
    expect(document.documentElement).not.toHaveAttribute('data-party-turbo');
    typeSecret(document.body, 'protube');
    unmount();
    expect(document.documentElement).not.toHaveAttribute('data-party-extreme');
    expect(jest.getTimerCount()).toBe(0);
  });

  it('does not activate ProTube inside a field and bounds rapid clicks at 1600 particles', () => {
    render(<PartyEffects />);
    const input = document.createElement('input');
    document.body.append(input);
    typeSecret(input, 'ProTube');
    expect(document.documentElement).not.toHaveAttribute('data-party-extreme');
    input.remove();
    typeSecret(document.body, 'ProTube');
    for (let i = 0; i < 30; i++) fireEvent.click(document.body, { detail: 1 });
    expect(document.querySelectorAll('.party-burst span')).toHaveLength(1600);
    expect(jest.getTimerCount()).toBe(8);
    fireEvent.keyDown(document.body, { key: 'Escape' });
    act(() => jest.advanceTimersByTime(900));
    expect(document.querySelectorAll('.party-burst')).toHaveLength(0);
  });

  it('animates newly mounted card shells independently and cleans removed cards and exit', async () => {
    const animate = jest.fn(() => ({ cancel: jest.fn(), onfinish: null }));
    Element.prototype.animate = animate as unknown as typeof Element.prototype.animate;
    window.matchMedia = jest
      .fn()
      .mockReturnValue({ matches: false, addEventListener: jest.fn(), removeEventListener: jest.fn() });
    const shell = document.createElement('div');
    shell.className = 'App--party';
    const first = document.createElement('div');
    first.className = 'video-card';
    shell.append(first);
    document.body.append(shell);
    const { unmount } = render(<PartyEffects />);
    typeSecret(document.body, 'ProTube');
    expect(first.style.getPropertyValue('--party-card-color')).not.toBe('');
    const second = document.createElement('div');
    second.className = 'video-card';
    await act(async () => {
      shell.append(second);
    });
    expect(second.style.getPropertyValue('--party-card-color')).not.toBe(
      first.style.getPropertyValue('--party-card-color')
    );
    const secondAnimation = animate.mock.results[animate.mock.results.length - 1].value;
    await act(async () => {
      second.remove();
    });
    expect(secondAnimation.cancel).toHaveBeenCalled();
    expect(second.style.getPropertyValue('--party-card-color')).toBe('');
    unmount();
    expect(first.style.getPropertyValue('--party-card-color')).toBe('');
    shell.remove();
  });

  it('uses static colored shells with reduced motion in ProTube', () => {
    const animate = jest.fn();
    Element.prototype.animate = animate;
    window.matchMedia = jest
      .fn()
      .mockReturnValue({ matches: true, addEventListener: jest.fn(), removeEventListener: jest.fn() });
    const shell = document.createElement('div');
    shell.className = 'App--party';
    const card = document.createElement('div');
    card.className = 'video-card';
    shell.append(card);
    document.body.append(shell);
    const { unmount } = render(<PartyEffects />);
    typeSecret(document.body, 'ProTube');
    expect(card.style.getPropertyValue('--party-card-color')).not.toBe('');
    expect(animate).not.toHaveBeenCalled();
    unmount();
    shell.remove();
  });

  it('uses 20, 100 and 200 particles in basic, Tecnocampus and ProTube and restores basic on Escape', () => {
    render(<PartyEffects />);
    const clickCount = () => {
      fireEvent.click(document.body, { detail: 1 });
      return document.querySelectorAll('.party-burst:last-child span').length;
    };
    expect(clickCount()).toBe(20);
    typeSecret();
    expect(clickCount()).toBe(100);
    typeSecret(document.body, 'ProTube');
    expect(clickCount()).toBe(200);
    typeSecret();
    expect(clickCount()).toBe(100);
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(clickCount()).toBe(20);
    act(() => jest.advanceTimersByTime(900));
    expect(document.querySelectorAll('.party-burst')).toHaveLength(0);
  });

  it('toggles Navidad with bounded snow, side gnomes and an illuminated tree', () => {
    const { unmount } = render(
      <StrictMode>
        <PartyEffects />
      </StrictMode>
    );
    expect(document.querySelector('.party-snow')).toBeNull();
    typeSecret(document.body, 'NaViDaD');
    expect(document.querySelectorAll('.party-snow span')).toHaveLength(240);
    expect(document.querySelectorAll('.party-gnome')).toHaveLength(4);
    expect(document.querySelectorAll('.party-tree-light')).toHaveLength(30);
    expect(document.querySelectorAll('.party-christmas-tree')).toHaveLength(2);
    expect(document.querySelector('.party-christmas-tree--left')).not.toBeNull();
    expect(document.querySelector('.party-christmas-tree--right')).not.toBeNull();
    expect(document.querySelector('.party-christmas-tree')).toHaveAttribute('aria-hidden', 'true');
    expect(jest.getTimerCount()).toBe(0);
    act(() => jest.advanceTimersByTime(120000));
    expect(document.querySelectorAll('.party-snow span')).toHaveLength(240);
    typeSecret(document.body, 'navidad');
    expect(document.querySelector('.party-snow')).toBeNull();
    expect(document.querySelector('.party-gnome')).toBeNull();
    typeSecret(document.body, 'navidad');
    unmount();
    expect(document.querySelector('.party-christmas-tree')).toBeNull();
    expect(jest.getTimerCount()).toBe(0);
  });

  it('combines Christmas with the other secrets and Escape clears all effects', () => {
    render(<PartyEffects />);
    typeSecret(document.body, 'navidad');
    typeSecret(document.body, 'ProTube');
    expect(document.querySelector('.party-snow')).not.toBeNull();
    expect(document.documentElement).toHaveAttribute('data-party-extreme', 'true');
    typeSecret(document.body, 'navidad');
    expect(document.querySelector('.party-snow')).toBeNull();
    expect(document.documentElement).toHaveAttribute('data-party-extreme', 'true');
    typeSecret(document.body, 'navidad');
    typeSecret();
    expect(document.querySelector('.party-snow')).not.toBeNull();
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(document.querySelector('.party-snow')).toBeNull();
    expect(document.documentElement).not.toHaveAttribute('data-party-turbo');
  });

  it('ignores Navidad in editable fields and interrupted sequences', () => {
    render(<PartyEffects />);
    for (const tag of ['input', 'textarea', 'select', 'div']) {
      const field = document.createElement(tag);
      if (tag === 'div') field.setAttribute('contenteditable', 'true');
      document.body.append(field);
      typeSecret(field, 'navidad');
      expect(document.querySelector('.party-snow')).toBeNull();
      field.remove();
    }
    typeSecret(document.body, 'navi');
    act(() => jest.advanceTimersByTime(2100));
    typeSecret(document.body, 'dad');
    expect(document.querySelector('.party-snow')).toBeNull();
    for (const key of 'navidad') fireEvent.keyDown(document.body, { key, ctrlKey: true });
    expect(document.querySelector('.party-snow')).toBeNull();
  });
  it('toggles Jordi independently, ignores editable fields and clears on Escape and exit', () => {
    const { unmount } = render(
      <StrictMode>
        <PartyEffects />
      </StrictMode>
    );
    expect(document.querySelector('.party-dancers')).toBeNull();
    for (const tag of ['input', 'textarea', 'select', 'div']) {
      const field = document.createElement(tag);
      if (tag === 'div') field.setAttribute('contenteditable', 'true');
      document.body.append(field);
      typeSecret(field, 'Jordi');
      expect(document.querySelector('.party-dancers')).toBeNull();
      field.remove();
    }
    typeSecret(document.body, 'jor');
    act(() => jest.advanceTimersByTime(2100));
    typeSecret(document.body, 'di');
    expect(document.querySelector('.party-dancers')).toBeNull();
    typeSecret(document.body, 'JoRdI');
    expect(document.querySelectorAll('.party-dancer')).toHaveLength(4);
    expect(document.querySelectorAll('image[href="/party/jordi/logo-one.png"]')).toHaveLength(4);
    expect(document.querySelectorAll('image[href="/party/jordi/logo-two.png"]')).toHaveLength(4);
    typeSecret(document.body, 'navidad');
    typeSecret(document.body, 'protube');
    typeSecret(document.body, 'jordi');
    expect(document.querySelector('.party-dancers')).toBeNull();
    expect(document.querySelector('.party-snow')).not.toBeNull();
    expect(document.documentElement).toHaveAttribute('data-party-extreme');
    typeSecret(document.body, 'jordi');
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(document.querySelector('.party-dancers')).toBeNull();
    expect(document.querySelector('.party-snow')).toBeNull();
    typeSecret(document.body, 'jordi');
    unmount();
    expect(document.querySelector('.party-dancers')).toBeNull();
    expect(jest.getTimerCount()).toBe(0);
  });
  it('makes all Jordis code in one sequence, inflates a bubble, changes palette and resets on Escape', () => {
    const { getByRole } = render(<PartyEffects />);
    typeSecret(document.body, 'jordi');
    const colors = () =>
      [...document.querySelectorAll<HTMLElement>('.party-lava-blob')].map((el) => el.style.background);
    const original = colors();
    fireEvent.click(getByRole('button', { name: 'Jordi 1' }));
    fireEvent.click(getByRole('button', { name: 'Jordi 2' }));
    expect(document.querySelectorAll('.party-laptop')).toHaveLength(4);
    expect(document.querySelectorAll('.party-angry')).toHaveLength(4);
    expect(getByRole('button', { name: 'Jordi 1' })).toHaveAttribute('aria-busy', 'true');
    act(() => jest.advanceTimersByTime(1500));
    expect(document.querySelectorAll('.party-hack-bubble')).toHaveLength(1);
    act(() => jest.advanceTimersByTime(999));
    expect(colors()).toEqual(original);
    act(() => jest.advanceTimersByTime(1));
    expect(colors()).not.toEqual(original);
    expect(document.querySelector('.party-hack-bubble--pop')).not.toBeNull();
    expect(document.documentElement).toHaveAttribute('data-party-hacked', 'true');
    act(() => jest.advanceTimersByTime(1000));
    expect(document.querySelector('.party-laptop')).toBeNull();
    expect(getByRole('button', { name: 'Jordi 1' })).toHaveAttribute('aria-busy', 'false');
    fireEvent.click(getByRole('button', { name: 'Jordi 2' }));
    act(() => jest.advanceTimersByTime(1500));
    expect(document.querySelector('.party-hack-bubble--light')).not.toBeNull();
    act(() => jest.advanceTimersByTime(1000));
    expect(colors()).toEqual(original);
    expect(document.querySelector('.party-hack-bubble--light.party-hack-bubble--pop')).not.toBeNull();
    expect(document.documentElement).not.toHaveAttribute('data-party-hacked');
    act(() => jest.advanceTimersByTime(1000));
    fireEvent.click(getByRole('button', { name: 'Jordi 1' }));
    act(() => jest.advanceTimersByTime(2500));
    expect(colors()).not.toEqual(original);
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(colors()).toEqual(original);
    expect(document.documentElement).not.toHaveAttribute('data-party-hacked');
    expect(jest.getTimerCount()).toBe(0);
  });

  it('cancels a pending Jordi hack when toggled off or unmounted', () => {
    const { getByRole, unmount } = render(<PartyEffects />);
    typeSecret(document.body, 'jordi');
    fireEvent.click(getByRole('button', { name: 'Jordi 1' }));
    typeSecret(document.body, 'jordi');
    expect(jest.getTimerCount()).toBe(0);
    act(() => jest.advanceTimersByTime(4000));
    expect(document.querySelector('.party-hack-bubble')).toBeNull();
    typeSecret(document.body, 'jordi');
    fireEvent.click(getByRole('button', { name: 'Jordi 1' }));
    unmount();
    expect(jest.getTimerCount()).toBe(0);
  });
});
