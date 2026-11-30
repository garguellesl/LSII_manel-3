import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { VideoCard } from '../VideoCard';

describe('VideoCard', () => {
  it('renders a playable link when no thumbnail was uploaded', () => {
    render(
      <MemoryRouter>
        <ul>
          <VideoCard video={{ id: 5, title: 'No thumbnail', thumbnailUrl: null, videoUrl: '/media/5.mp4' }} />
        </ul>
      </MemoryRouter>
    );
    expect(screen.getByRole('link', { name: 'Ver No thumbnail' })).toHaveAttribute('href', '/videos/5');
    expect(document.querySelector('img')).toBeNull();
  });
  it('renders the thumbnail and title as a link to the player page', () => {
    render(
      <MemoryRouter>
        <ul>
          <VideoCard video={{ id: 5, title: 'My video', thumbnailUrl: '/media/5.webp', videoUrl: '/media/5.mp4' }} />
        </ul>
      </MemoryRouter>
    );

    const link = screen.getByRole('link', { name: 'Ver My video' });
    expect(link).toHaveAttribute('href', '/videos/5');
    expect(screen.getByRole('heading', { name: 'My video' })).toBeInTheDocument();
    expect(link.querySelector('img')).toHaveAttribute('src', 'development/5.webp');
    expect(link.querySelector('video')).toBeNull();
  });

  it('shows public like and dislike totals without voter details', () => {
    render(
      <MemoryRouter>
        <ul>
          <VideoCard
            video={{
              id: 6,
              title: 'Counts',
              thumbnailUrl: '/6.webp',
              videoUrl: '/6.mp4',
              likesCount: 12,
              dislikesCount: 3,
            }}
          />
        </ul>
      </MemoryRouter>
    );
    expect(screen.getByLabelText('Reacciones al vídeo')).toHaveTextContent('👍 12 · 👎 3');
    expect(screen.queryByText(/@|user/i)).not.toBeInTheDocument();
  });

  it('renders optional per-item actions below the card without affecting other callers', () => {
    render(
      <MemoryRouter>
        <ul>
          <VideoCard
            video={{ id: 9, title: 'With actions', thumbnailUrl: null }}
            actions={<button type="button">Quitar</button>}
          />
        </ul>
      </MemoryRouter>
    );
    expect(screen.getByRole('button', { name: 'Quitar' })).toBeInTheDocument();
  });
});
