import { DtoSurahTranslations } from '@shared/schema/response/translation';
import { inject, Injectable } from '@angular/core';
import { DtoAyah, DtoJuz, DtoPage, DtoQuranSearch, DtoSurah, DtoSurahAyahs } from '@shared/schema/response/quran';
import { ApiClient } from '../api';

/** The backend's `quran` area. The text is shown exactly as received (AGENTS.md §6.1). */
@Injectable({ providedIn: 'root' })
export class QuranService {
  /** The backend. */
  private readonly api = inject(ApiClient);

  /**
   * The 114 surahs: names, Makki / Madani, ayahs, first page — the index.
   *
   * @returns the surahs, in mushaf order
   */
  getSurahs(): Promise<DtoSurah[]> {
    return this.api.get<DtoSurah[]>('/v1/surahs');
  }

  /**
   * One complete ayah for a source reference, with no client-side changes to its text.
   *
   * @param surah the surah number
   * @param ayah the number within that surah
   * @returns the requested ayah
   */
  getAyah(surah: number, ayah: number): Promise<DtoAyah> {
    return this.api.get<DtoAyah>(`/v1/surahs/${surah}/ayahs/${ayah}`);
  }

  /**
   * The 30 juz with their first ayah and page.
   *
   * @returns the juz, in order
   */
  getJuzs(): Promise<DtoJuz[]> {
    return this.api.get<DtoJuz[]>('/v1/juzs');
  }

  /**
   * A surah with its ayahs.
   *
   * @param surah the surah's number, 1 – 114
   * @returns the surah, its ayahs and the text's source
   */
  getSurahAyahs(surah: number): Promise<DtoSurahAyahs> {
    return this.api.get<DtoSurahAyahs>(`/v1/surahs/${surah}/ayahs`);
  }

  /**
   * A surah's translations of the meanings in the interface language (the request's Accept-Language) — from QuranEnc
   * and the Quran Foundation, each with its own source.
   *
   * @param surah the surah's number, 1 – 114
   * @returns the translations, none when the language has none
   */
  getSurahTranslations(surah: number): Promise<DtoSurahTranslations> {
    return this.api.get<DtoSurahTranslations>(`/v1/surahs/${surah}/translations`);
  }

  /**
   * The ayahs that start on a page of the Madinah mushaf.
   *
   * @param page the page, 1 – 604
   * @returns the page
   */
  getPage(page: number): Promise<DtoPage> {
    return this.api.get<DtoPage>(`/v1/pages/${page}`);
  }

  /**
   * Searches the Quran (F16): words with or without tashkeel, a surah's name or number, a reference such as `2:255`.
   *
   * @param q what the visitor typed
   * @param page the page of hits, from 0
   * @param size the page size
   * @returns the answer
   */
  search(q: string, page = 0, size = 20): Promise<DtoQuranSearch> {
    const params = new URLSearchParams({ q, page: String(page), size: String(size) });
    return this.api.get<DtoQuranSearch>(`/v1/quran-search?${params}`);
  }
}
