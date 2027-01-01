import { inject, Injectable } from '@angular/core';
import { DtoAyahMeanings } from '@shared/schema/response/meaning';
import { ApiClient } from '@shared/service/integration/api';

/** The backend's `meaning` area (F34): the meanings of an ayah's words, from named books. */
@Injectable({ providedIn: 'root' })
export class MeaningService {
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
