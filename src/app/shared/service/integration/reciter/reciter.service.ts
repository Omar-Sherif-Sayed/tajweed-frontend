import { inject, Injectable } from '@angular/core';
import { DtoRecitation, DtoReciter, DtoReciterName, DtoSurahTimings, DtoSurahWaveform } from '@shared/schema/response/reciter';
import { ApiClient } from '../api';

/** The backend's `reciter` area (F3, F4, F11). */
@Injectable({ providedIn: 'root' })
export class ReciterService {
  /** The backend. */
  private readonly api = inject(ApiClient);

  /**
   * The reciter picker: every reciter with his recitations, Hafs first.
   *
   * @returns the reciters
   */
  getReciters(): Promise<DtoReciter[]> {
    return this.api.get<DtoReciter[]>('/v1/reciters');
  }

  /**
   * Every reciter by his name alone, for a search by name.
   *
   * @returns the names
   */
  getNames(): Promise<readonly DtoReciterName[]> {
    return this.api.get<readonly DtoReciterName[]>('/v1/reciters/names');
  }

  /**
   * What a player needs: the surahs, the sources in order, the credits.
   *
   * @param id the recitation
   * @returns the recitation
   */
  getRecitation(id: number): Promise<DtoRecitation> {
    return this.api.get<DtoRecitation>(`/v1/recitations/${id}`);
  }

  /**
   * The ayah timings of a surah file.
   *
   * @param id the recitation
   * @param surah the surah
   * @returns the timings
   */
  getTimings(id: number, surah: number): Promise<DtoSurahTimings> {
    return this.api.get<DtoSurahTimings>(`/v1/recitations/${id}/surahs/${surah}/timings`);
  }

  /**
   * The loudness of a surah file, for the seek bar. The first request only starts the reading of the file.
   *
   * @param id the recitation
   * @param surah the surah
   * @returns the values, or whether to ask again
   */
  getWaveform(id: number, surah: number): Promise<DtoSurahWaveform> {
    return this.api.get<DtoSurahWaveform>(`/v1/recitations/${id}/surahs/${surah}/waveform`);
  }
}
