/**
 * The player's types (F3, F7, F11), apart from the player (2026-12-01) so that its parts share them.
 */
import { DtoRadioStation } from '@shared/schema/response/radio';
import { DtoRecitation } from '@shared/schema/response/reciter';

/** What the player is doing. */
export type PlayerStatus = 'idle' | 'loading' | 'playing' | 'paused' | 'reconnecting';

/** How a recitation is played (F3). */
export type RecitationMode = 'surah' | 'range' | 'endless';

/** A request to play a recitation. */
export interface RecitationRequest {
  /** The recitation, as `GET /v1/recitations/{id}` gives it. */
  readonly recitation: DtoRecitation;
  /** The surah to start with. */
  readonly surah: number;
  /** One surah, a range of ayahs, or to the end and again from Al-Fatihah. */
  readonly mode: RecitationMode;
  /** The first ayah (range and endless modes; default 1). */
  readonly from?: number;
  /** The last ayah (range mode; default the surah's last). */
  readonly to?: number;
  /** How many times the surah or the range is played (1 = once). */
  readonly repeat?: number;
}

/** What is playing. */
export type NowPlaying =
  | {
      /** A recitation. */
      readonly kind: 'recitation';
      /** The recitation. */
      readonly recitation: DtoRecitation;
      /** The mode. */
      readonly mode: RecitationMode;
      /** The surah being played. */
      readonly surah: number;
      /** The ayah being recited, when known (ayah files, or a surah file with timings). */
      readonly ayah: number | null;
    }
  | {
      /** A radio station. */
      readonly kind: 'radio';
      /** The station. */
      readonly station: DtoRadioStation;
    };

/** A change of the surah or the ayah being played. */
export interface NowChange {
  /** The surah. */
  readonly surah?: number;
  /** The ayah, or `null` when it is not known. */
  readonly ayah?: number | null;
}

/** One playable address of the current item, with what is needed to resume on it. */
export interface Source {
  /** `SURAH_FILE`, `AYAH_FILE`, or a radio `STREAM`. */
  readonly kind: 'SURAH_FILE' | 'AYAH_FILE' | 'STREAM';
  /** The address or its template. */
  readonly url: string;
}
