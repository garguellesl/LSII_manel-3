import { clearQueueStorage, QUEUE_STORAGE_KEY, readQueue, writeQueue } from '../queueStorage';

describe('queueStorage', () => {
  beforeEach(() => window.sessionStorage.clear());

  it('returns an empty queue when nothing is stored', () => {
    expect(readQueue()).toEqual({ ownerId: null, items: [] });
  });

  it('round-trips a written queue', () => {
    const state = { ownerId: 'account:3', items: [{ videoId: 1, title: 'One', thumbnailUrl: '/1.webp' }] };
    writeQueue(state);
    expect(readQueue()).toEqual(state);
  });

  it('clears the stored queue', () => {
    writeQueue({ ownerId: 'account:3', items: [{ videoId: 1, title: 'One', thumbnailUrl: null }] });
    clearQueueStorage();
    expect(readQueue()).toEqual({ ownerId: null, items: [] });
  });

  it('discards malformed or partially corrupted stored data instead of throwing', () => {
    window.sessionStorage.setItem(QUEUE_STORAGE_KEY, 'not json');
    expect(readQueue()).toEqual({ ownerId: null, items: [] });

    window.sessionStorage.setItem(
      QUEUE_STORAGE_KEY,
      JSON.stringify({
        ownerId: 'account:3',
        items: [{ videoId: 1, title: 'Valid', thumbnailUrl: null }, { videoId: 'bad' }, 'nope'],
      })
    );
    expect(readQueue()).toEqual({ ownerId: 'account:3', items: [{ videoId: 1, title: 'Valid', thumbnailUrl: null }] });
  });

  it('falls back to an empty queue when storage read access throws', () => {
    jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied');
    });
    expect(readQueue()).toEqual({ ownerId: null, items: [] });
    jest.restoreAllMocks();
  });

  it('never throws when storage write access fails', () => {
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('denied');
    });
    expect(() => writeQueue({ ownerId: 'account:3', items: [] })).not.toThrow();
    jest.restoreAllMocks();
  });

  it('never throws when storage removal fails', () => {
    jest.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('denied');
    });
    expect(() => clearQueueStorage()).not.toThrow();
    jest.restoreAllMocks();
  });
});
