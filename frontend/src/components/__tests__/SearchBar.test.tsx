import { act, render, screen, fireEvent } from '@testing-library/react';
import { SearchBar } from '../SearchBar';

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

const speech = (text: string, isFinal: boolean) => ({
  resultIndex: 0,
  results: [{ isFinal, 0: { transcript: text } }],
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

describe('SearchBar', () => {
  it('renders search input with accessible role and placeholder', () => {
    render(<SearchBar value="" onChange={jest.fn()} />);

    const searchInput = screen.getByRole('searchbox', { name: /Buscar vídeos por título/i });
    expect(searchInput).toBeInTheDocument();
    expect(searchInput).toHaveAttribute('placeholder', 'Buscar vídeos por título o descripción...');
    expect(searchInput).toHaveValue('');
  });

  it('is exposed as a search landmark', () => {
    render(<SearchBar value="" onChange={jest.fn()} />);

    expect(screen.getByRole('search')).toContainElement(screen.getByRole('searchbox'));
  });

  it('calls onChange when user types in the input', () => {
    const handleChange = jest.fn();
    render(<SearchBar value="" onChange={handleChange} />);

    const searchInput = screen.getByRole('searchbox', { name: /Buscar vídeos por título/i });
    fireEvent.change(searchInput, { target: { value: 'Tutorial' } });

    expect(handleChange).toHaveBeenCalledWith('Tutorial');
  });

  it('renders clear button when value is not empty and clears input on click', () => {
    const handleChange = jest.fn();
    render(<SearchBar value="hello" onChange={handleChange} />);

    const clearButton = screen.getByRole('button', { name: /Borrar búsqueda/i });
    expect(clearButton).toBeInTheDocument();

    fireEvent.click(clearButton);
    expect(handleChange).toHaveBeenCalledWith('');
  });

  it('does not render clear button when value is empty', () => {
    render(<SearchBar value="" onChange={jest.fn()} />);

    expect(screen.queryByRole('button', { name: /Borrar búsqueda/i })).not.toBeInTheDocument();
  });

  describe('voice search', () => {
    it('starts listening only after the user presses the microphone button', () => {
      render(<SearchBar value="" onChange={jest.fn()} />);

      expect(instances).toHaveLength(0);
      fireEvent.click(screen.getByRole('button', { name: 'Buscar por voz' }));

      expect(instances).toHaveLength(1);
      expect(instances[0].start).toHaveBeenCalledTimes(1);
      expect(instances[0].lang).toBe('es-ES');
      expect(screen.getByRole('button', { name: 'Detener el dictado' })).toBeInTheDocument();
      expect(screen.getByRole('status')).toHaveTextContent('Escuchando…');
    });

    it('shows partial text without searching and fills the query only with the final transcript', () => {
      const handleChange = jest.fn();
      render(<SearchBar value="" onChange={handleChange} />);
      fireEvent.click(screen.getByRole('button', { name: 'Buscar por voz' }));

      act(() => instances[0].onresult?.(speech('gatos', false)));
      expect(screen.getByText('gatos')).toHaveAttribute('aria-hidden', 'true');
      expect(handleChange).not.toHaveBeenCalled();

      act(() => instances[0].onresult?.(speech('gatos tocando piano', true)));
      expect(handleChange).toHaveBeenCalledTimes(1);
      expect(handleChange).toHaveBeenCalledWith('gatos tocando piano');
    });

    it('cancels dictation with Escape without clearing typed text or searching', () => {
      const handleChange = jest.fn();
      render(<SearchBar value="hola" onChange={handleChange} />);
      fireEvent.click(screen.getByRole('button', { name: 'Buscar por voz' }));

      fireEvent.keyDown(screen.getByRole('searchbox'), { key: 'Escape' });

      expect(instances[0].abort).toHaveBeenCalled();
      expect(screen.getByRole('button', { name: 'Buscar por voz' })).toBeInTheDocument();
      expect(handleChange).not.toHaveBeenCalled();
      expect(screen.getByRole('searchbox')).toHaveValue('hola');
    });

    it('reports denied permission as an alert and keeps typed search working', () => {
      const handleChange = jest.fn();
      render(<SearchBar value="hola" onChange={handleChange} />);
      fireEvent.click(screen.getByRole('button', { name: 'Buscar por voz' }));

      act(() => instances[0].onerror?.({ error: 'not-allowed' }));

      expect(screen.getByRole('alert')).toHaveTextContent('No se ha permitido el acceso al micrófono');
      fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'otra' } });
      expect(handleChange).toHaveBeenCalledWith('otra');
    });

    it('explains an unsupported browser without disabling typed search', () => {
      delete scope.SpeechRecognition;
      const handleChange = jest.fn();
      render(<SearchBar value="" onChange={handleChange} />);

      fireEvent.click(screen.getByRole('button', { name: 'Buscar por voz' }));

      expect(instances).toHaveLength(0);
      expect(screen.getByRole('alert')).toHaveTextContent('La búsqueda por voz no está disponible en este navegador');
      expect(screen.getByRole('searchbox')).toBeEnabled();
    });
  });
});
