import { inject } from '@angular/core';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { DtoHadithChapter, DtoTopicSummary } from '@shared/schema/response/topic';
import { DtoCollectionHadith } from '@shared/schema/response/hadith';
import { QuranService } from '@shared/service/integration/quran/quran.service';
import { SettingsService } from '@shared/service/settings.service';
import { surahName } from '@shared/utils/quran-text';
import { plainText } from '@shared/utils/tashkeel';

/** A text longer than this opens with its first lines. */
export const LONG_TEXT = 620;

/** A chapter as a station shows it. */
export interface ShownChapter {
  /** The chapter. */
  readonly chapter: DtoHadithChapter;
  /** Its hadiths that its source did not grade weak. */
  readonly hadiths: readonly DtoCollectionHadith[];
}

/**
 * The names of the surahs in the interface's writing. Call it where `inject` works.
 *
 * @returns a surah's number → its name, empty until the index has come
 */
export function injectSurahNames(): (surah: number) => string {
  const quran = inject(QuranService);
  const settings = inject(SettingsService);
  const surahs = injectQuery(() => ({
    queryKey: ['surahs', settings.preferences().lang],
    queryFn: () => quran.getSurahs(),
    staleTime: Infinity,
  }));
  return (surah) => {
    const found = surahs.data()?.find((s) => s.number === surah);
    return found ? surahName(found, settings.preferences().lang) : '';
  };
}

/**
 * The text key of a subject's name. A subject the interface does not name yet is shown in Arabic by the page.
 *
 * @param topic the subject
 * @returns the key
 */
export function topicKey(topic: Pick<DtoTopicSummary, 'code'>): string {
  return `topics.name.${topic.code}`;
}

/**
 * The length of a hadith's Arabic words, without its markup.
 *
 * @param hadith the hadith
 * @returns the letters and spaces
 */
export function hadithLength(hadith: DtoCollectionHadith): number {
  return plainText(hadith.texts.find((t) => t.language === 'ar')?.body ?? '').length;
}

/**
 * The subject of the day: they take turns, one a day.
 *
 * @param topics the subjects
 * @param now the time, in milliseconds
 * @returns the subject, or `undefined` when there is none
 */
export function topicOfDay<T>(topics: readonly T[], now: number): T | undefined {
  return topics[Math.floor(now / 86_400_000) % topics.length];
}
