import { NowPlaying } from './player-types';

/** What the lock-screen and media-key buttons do. */
export interface MediaControls {
  /** Play, or resume. */
  readonly play: () => void;
  /** Pause. */
  readonly pause: () => void;
  /** Stop. */
  readonly stop: () => void;
  /** The next surah. */
  readonly next: () => void;
}

/**
 * Connects the lock-screen and media-key buttons to the player (Media Session, AGENTS.md §8.2 — the web's background
 * playback controls). Split from the player on 2026-12-01.
 *
 * @param view - the browser window, or `null` on the server
 * @param controls - what each button does
 */
export function setupMediaSession(view: Window | null, controls: MediaControls): void {
  const session = view?.navigator.mediaSession;
  if (!session) {
    return;
  }
  session.setActionHandler('play', controls.play);
  session.setActionHandler('pause', controls.pause);
  session.setActionHandler('stop', controls.stop);
  session.setActionHandler('nexttrack', controls.next);
}

/**
 * Names what is playing on the lock screen: a station by its names, a recitation by its surah, reciter and label.
 *
 * @param view - the browser window, or `null` on the server
 * @param now - what is playing, or `null`
 */
export function mediaMetadata(view: Window | null, now: NowPlaying | null): void {
  if (!view?.navigator.mediaSession || !now || typeof MediaMetadata === 'undefined') {
    return;
  }
  view.navigator.mediaSession.metadata =
    now.kind === 'radio'
      ? new MediaMetadata({ title: now.station.nameAr, artist: now.station.nameEn })
      : new MediaMetadata({ title: `${now.surah}`, artist: now.recitation.reciterNameAr, album: now.recitation.recitation.nameAr });
}
