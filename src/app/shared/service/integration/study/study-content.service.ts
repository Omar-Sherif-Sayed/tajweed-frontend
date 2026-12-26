import { inject, Injectable } from '@angular/core';
import { DtoAyahMeanings } from '@shared/schema/response/study';
import { ApiClient } from '../api';

/** The backend's `study` area (F34): what helps to understand an ayah, from named books. */
@Injectable({ providedIn: 'root' })
export class StudyContentService {
  /** The backend. */
  private readonly api = inject(ApiClient);

  /**
   * The meanings of an ayah's difficult words.
   *
   * @param surah the surah
   * @param ayah the ayah
   * @returns the books that explain a word of it, in Arabic
   */
  getAyahMeanings(surah: number, ayah: number): Promise<DtoAyahMeanings> {
    return this.api.get<DtoAyahMeanings>(`/v1/surahs/${surah}/ayahs/${ayah}/meanings`);
  }
}
