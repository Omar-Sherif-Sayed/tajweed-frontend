import { Pipe, PipeTransform } from '@angular/core';
import { displayHtml, displayText } from '@shared/utils/tashkeel';

/**
 * A plain text with or without its tashkeel, its Quran passages always as stored (`shared/utils/tashkeel.ts`).
 * Usage: `{{ text | tashkeel: shown }}`.
 */
@Pipe({ name: 'tashkeel' })
export class TashkeelPipe implements PipeTransform {
  /**
   * @param text the text as stored
   * @param shown whether the tashkeel is shown
   * @returns the text for display
   */
  transform(text: string | null | undefined, shown: boolean): string {
    return text ? displayText(text, shown) : '';
  }
}

/**
 * An HTML text (a tafsir, a hadith of sunnah.com) with or without its tashkeel, its Quran elements and bracketed
 * passages always as stored. Usage: `[innerHTML]="html | tashkeelHtml: shown"` (Angular still sanitises it).
 */
@Pipe({ name: 'tashkeelHtml' })
export class TashkeelHtmlPipe implements PipeTransform {
  /**
   * @param html the HTML as stored
   * @param shown whether the tashkeel is shown
   * @returns the HTML for display
   */
  transform(html: string | null | undefined, shown: boolean): string {
    return html ? displayHtml(html, shown) : '';
  }
}
