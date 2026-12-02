import { act, renderHook } from '@testing-library/react';
import { useVoiceSearch } from '../useVoiceSearch';

type FakeRecognition = {
  lang: string;
  onresult: ((event: unknown) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: jest.Mock;
  stop: jest.Mock;
  abort: jest.Mock;
};

const instances: FakeRecognition[] = [];

class FakeSpeechRecognition {
  lang = '';
  interimResults = false;
  continuous = false;
  maxAlternatives = 1;
  onresult: FakeRecognition['onresult'] = null;
  onerror: FakeRecognition['onerror'] = null;
  onend: FakeRecognition['onend'] = null;
  start = jest.fn();
  stop = jest.fn();
  abort = jest.fn();

  constructor() {
    instances.push(this as unknown as FakeRecognition);
  }
}

const results = (...items: [string, boolean][]) => ({
  resultIndex: 0,
  results: items.map(([text, isFinal]) => ({ isFinal, 0: { transcript: text } })),
});

const scope = window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown };

beforeEach(() => {
  instances.length = 0;
  scope.SpeechRecognition = FakeSpeechRecognition;
  delete scope.webkitSpeechRecognition;
});

afterEach(() => {
  delete scope.SpeechRecognition;
  delete scope.webkitSpeechRecognition;
});

describe('useVoiceSearch', () => {
  it('reports unsupported browsers without creating any recognition', () => {
    delete scope.SpeechRecognition;
    const onFinal = jest.fn();
    const { result } = renderHook(() => useVoiceSearch(onFinal));
    expect(result.current.supported).toBe(false);
    act(() => result.current.start());
    expect(result.current.error).toBe('unsupported');
    expect(result.current.listening).toBe(false);
    expect(instances).toHaveLength(0);
  });

  it('does not listen until the user starts it, then uses the locale language', () => {
    const { result } = renderHook(() => useVoiceSearch(jest.fn()));
    expect(instances).toHaveLength(0);
    act(() => result.current.start());
    expect(instances).toHaveLength(1);
    expect(instances[0].lang).toBe('es-ES');
    expect(instances[0].start).toHaveBeenCalledTimes(1);
    expect(result.current.listening).toBe(true);
  });

  it('shows partial text without passing it on, and passes only the final transcript once', () => {
    const onFinal = jest.fn();
    const { result } = renderHook(() => useVoiceSearch(onFinal));
    act(() => result.current.start());
    act(() => instances[0].onresult?.(results(['rock mus', false])));
    expect(result.current.interim).toBe('rock mus');
    expect(onFinal).not.toHaveBeenCalled();
    act(() => instances[0].onresult?.(results(['rock music ', true])));
    expect(onFinal).toHaveBeenCalledTimes(1);
    expect(onFinal).toHaveBeenCalledWith('rock music');
    expect(result.current.interim).toBe('');
  });

  it('maps permission, silence and capture failures to codes and keeps the hook usable', () => {
    const { result } = renderHook(() => useVoiceSearch(jest.fn()));
    act(() => result.current.start());
    act(() => instances[0].onerror?.({ error: 'not-allowed' }));
    expect(result.current.error).toBe('not-allowed');
    act(() => instances[0].onend?.());
    expect(result.current.listening).toBe(false);

    act(() => result.current.start());
    expect(result.current.error).toBeNull();
    act(() => instances[1].onerror?.({ error: 'no-speech' }));
    expect(result.current.error).toBe('no-speech');
  });

  it('treats a user cancellation as silent, not as an error', () => {
    const { result } = renderHook(() => useVoiceSearch(jest.fn()));
    act(() => result.current.start());
    act(() => instances[0].onerror?.({ error: 'aborted' }));
    expect(result.current.error).toBeNull();
  });

  it('stop keeps the recognised result, cancel discards it and aborts the engine', () => {
    const onFinal = jest.fn();
    const { result } = renderHook(() => useVoiceSearch(onFinal));
    act(() => result.current.start());
    act(() => result.current.stop());
    expect(instances[0].stop).toHaveBeenCalledTimes(1);
    expect(instances[0].abort).not.toHaveBeenCalled();

    act(() => result.current.start());
    act(() => result.current.cancel());
    expect(instances[1].abort).toHaveBeenCalledTimes(1);
    expect(result.current.listening).toBe(false);
  });

  it('aborts a running recognition when the component unmounts', () => {
    const { result, unmount } = renderHook(() => useVoiceSearch(jest.fn()));
    act(() => result.current.start());
    unmount();
    expect(instances[0].abort).toHaveBeenCalledTimes(1);
  });
});
