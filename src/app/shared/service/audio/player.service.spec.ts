import { TestBed } from '@angular/core/testing';
import { DtoRadioStation } from '@shared/schema/response/radio';
import { DtoRecitation } from '@shared/schema/response/reciter';
import { QuranService } from '@shared/service/integration/quran/quran.service';
import { ReciterService } from '@shared/service/integration/reciter/reciter.service';
import { PlayerService } from './player.service';

/** Three ayahs of a surah file. */
const TIMINGS = [
  { ayah: 1, startMs: 0, endMs: 4000 },
  { ayah: 2, startMs: 4000, endMs: 9000 },
  { ayah: 3, startMs: 9000, endMs: 12_000 },
];

/** A recitation with one surah file. */
const RECITATION = {
  recitation: { id: 7, hasTimings: true },
  surahs: [108],
  sources: [{ priority: 1, kind: 'SURAH_FILE', status: 'OK', urlTemplate: 'https://audio.test/{surah}.mp3' }],
} as unknown as DtoRecitation;

describe('PlayerService: the seek bar', () => {
  let audio: HTMLAudioElement;
  let player: PlayerService;

  /**
   * What the browser says when it has read the beginning of the file.
   *
   * @param seconds the file's length
   */
  const loaded = (seconds: number): void => {
    Object.defineProperty(audio, 'duration', { value: seconds, configurable: true });
    Object.defineProperty(audio, 'readyState', { value: 4, configurable: true });
    audio.dispatchEvent(new Event('durationchange'));
    audio.dispatchEvent(new Event('loadedmetadata'));
    audio.dispatchEvent(new Event('playing'));
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        { provide: QuranService, useValue: { getSurahs: () => Promise.resolve([{ number: 108, ayahCount: 3 }]) } },
        { provide: ReciterService, useValue: { getTimings: () => Promise.resolve({ timings: TIMINGS }) } },
      ],
    });
    audio = document.createElement('audio');
    Object.assign(audio, { load: () => undefined, play: () => Promise.resolve(), pause: () => undefined });
    const create = document.createElement.bind(document);
    vi.spyOn(document, 'createElement').mockImplementation((tag: string) => (tag === 'audio' ? audio : create(tag)));
    player = TestBed.inject(PlayerService);
  });

  afterEach(() => vi.restoreAllMocks());

  it('goes to a moment, names its ayah, and stays inside the surah', async () => {
    await player.playRecitation({ recitation: RECITATION, surah: 108, mode: 'surah' });
    expect(player.seekable()).toBe(true);
    player.seek(5000);
    expect(player.positionMs()).toBe(0);
    loaded(12);
    expect(player.stretch()).toEqual({ startMs: 0, endMs: 12_000 });
    player.seek(5000);
    expect(audio.currentTime).toBe(5);
    expect(player.now()).toMatchObject({ ayah: 2 });
    player.seek(99_000);
    expect(audio.currentTime).toBeCloseTo(11.7);
    player.seek(-1);
    expect(audio.currentTime).toBe(0);
  });

  it('moves while paused, and resumes from there', async () => {
    await player.playRecitation({ recitation: RECITATION, surah: 108, mode: 'surah' });
    loaded(12);
    player.pause();
    player.seek(9500);
    expect(player.status()).toBe('paused');
    expect(player.positionMs()).toBe(9500);
    expect(player.now()).toMatchObject({ ayah: 3 });
    player.resume();
    expect(audio.currentTime).toBe(9.5);
  });

  it('keeps to the chosen range, and a place chosen while reconnecting is where it resumes', async () => {
    await player.playRecitation({ recitation: RECITATION, surah: 108, mode: 'range', from: 2, to: 2 });
    loaded(12);
    expect(player.stretch()).toEqual({ startMs: 4000, endMs: 9000 });
    player.seek(0);
    expect(audio.currentTime).toBe(4);
    audio.dispatchEvent(new Event('error'));
    Object.defineProperty(audio, 'readyState', { value: 0, configurable: true });
    audio.currentTime = 0;
    player.seek(6000);
    audio.dispatchEvent(new Event('loadedmetadata'));
    expect(audio.currentTime).toBe(6);
  });

  it('stays at the last ayah heard when it ends, and starts again from the first one asked for', async () => {
    await player.playRecitation({ recitation: RECITATION, surah: 108, mode: 'range', from: 2, to: 2 });
    loaded(12);
    audio.currentTime = 9;
    audio.dispatchEvent(new Event('timeupdate'));
    await vi.waitFor(() => expect(player.status()).toBe('paused'));
    expect(player.now()).toMatchObject({ surah: 108, ayah: 2 });
    player.resume();
    await vi.waitFor(() => expect(player.status()).toBe('loading'));
    loaded(12);
    expect(audio.currentTime).toBe(4);
  });
});

/** A station with one stream. */
const STATION = { id: 1, nameAr: 'TEST', nameEn: 'TEST', streams: [{ priority: 1, status: 'OK', url: 'https://radio.test/live' }] } as unknown as DtoRadioStation;

describe('PlayerService: the sound comes back by itself', () => {
  let audio: HTMLAudioElement;
  let player: PlayerService;
  let plays: number;
  let online: boolean;
  let getTimings: () => Promise<unknown>;

  /**
   * The browser says something.
   *
   * @param event its name
   */
  const says = (event: string): void => void audio.dispatchEvent(new Event(event));

  /** The network comes back. */
  const back = (): void => {
    online = true;
    window.dispatchEvent(new Event('online'));
  };

  beforeEach(() => {
    vi.useFakeTimers();
    plays = 0;
    online = true;
    getTimings = () => Promise.resolve({ timings: TIMINGS });
    vi.spyOn(window.navigator, 'onLine', 'get').mockImplementation(() => online);
    TestBed.configureTestingModule({
      providers: [
        { provide: QuranService, useValue: { getSurahs: () => Promise.resolve([{ number: 108, ayahCount: 3 }]) } },
        { provide: ReciterService, useValue: { getTimings: () => getTimings() } },
      ],
    });
    audio = document.createElement('audio');
    Object.assign(audio, { load: () => undefined, play: () => (plays++, Promise.resolve()), pause: () => undefined });
    const create = document.createElement.bind(document);
    vi.spyOn(document, 'createElement').mockImplementation((tag: string) => (tag === 'audio' ? audio : create(tag)));
    player = TestBed.inject(PlayerService);
  });

  afterEach(() => {
    player.stop();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('a station that falls silent without an error is asked for again, without limit', () => {
    player.playRadio(STATION);
    says('playing');
    for (let i = 0; i < 5; i++) {
      vi.advanceTimersByTime(4000);
      says('timeupdate');
    }
    expect(plays).toBe(1);
    vi.advanceTimersByTime(10_000);
    expect(player.status()).toBe('reconnecting');
    vi.advanceTimersByTime(1000);
    expect(plays).toBe(2);
    vi.advanceTimersByTime(10 * 60_000);
    expect(plays).toBeGreaterThan(10);
    says('playing');
    expect(player.status()).toBe('playing');
  });

  it('a stream that ends has failed: a station never ends', () => {
    player.playRadio(STATION);
    says('playing');
    says('ended');
    expect(player.status()).toBe('reconnecting');
    vi.advanceTimersByTime(1000);
    expect(plays).toBe(2);
  });

  it('comes back at once with the network, though the browser said nothing of the silence', () => {
    player.playRadio(STATION);
    says('playing');
    vi.advanceTimersByTime(3000);
    back();
    expect(plays).toBe(2);
  });

  it('is left alone when the network comes back and the sound never stopped', () => {
    player.playRadio(STATION);
    says('playing');
    vi.advanceTimersByTime(3000);
    says('timeupdate');
    back();
    expect(plays).toBe(1);
  });

  it('says at once that it reconnects when the sound waits and there is no network', () => {
    player.playRadio(STATION);
    says('playing');
    online = false;
    says('waiting');
    expect(player.status()).toBe('reconnecting');
  });

  it('never starts again what the visitor or the device paused', () => {
    player.playRadio(STATION);
    says('playing');
    player.pause();
    vi.advanceTimersByTime(60_000);
    back();
    expect(plays).toBe(1);
    player.resume();
    says('playing');
    // The earphones are taken out: the element is paused by the device.
    Object.defineProperty(audio, 'paused', { value: true, configurable: true });
    says('pause');
    expect(player.status()).toBe('paused');
    vi.advanceTimersByTime(60_000);
    expect(plays).toBe(2);
  });

  it('a surah file cut short goes on from where it stopped; one that ends there again is as long as that', async () => {
    await player.playRecitation({ recitation: RECITATION, surah: 108, mode: 'surah' });
    says('playing');
    audio.currentTime = 6;
    says('timeupdate');
    says('ended');
    expect(player.status()).toBe('reconnecting');
    vi.advanceTimersByTime(1000);
    expect(plays).toBe(2);
    says('loadedmetadata');
    expect(audio.currentTime).toBe(6);
    says('playing');
    says('ended');
    await vi.advanceTimersByTimeAsync(0);
    expect(player.status()).toBe('paused');
    expect(player.now()).toMatchObject({ ayah: 3 });
  });

  it('a surah paused after it failed is asked for again from where it stopped', async () => {
    await player.playRecitation({ recitation: RECITATION, surah: 108, mode: 'surah' });
    says('playing');
    audio.currentTime = 5;
    says('timeupdate');
    says('error');
    player.pause();
    player.resume();
    expect(plays).toBe(2);
    says('loadedmetadata');
    expect(audio.currentTime).toBe(5);
  });

  it('timings that could not be fetched are asked for again, and the surah starts at its ayah', async () => {
    getTimings = () => Promise.reject(new Error('TEST'));
    await player.playRecitation({ recitation: RECITATION, surah: 108, mode: 'range', from: 2, to: 3 });
    expect(player.timings()).toEqual([]);
    says('error');
    getTimings = () => Promise.resolve({ timings: TIMINGS });
    await vi.advanceTimersByTimeAsync(1000);
    expect(player.timings()).toHaveLength(3);
    says('loadedmetadata');
    expect(audio.currentTime).toBe(4);
  });
});
