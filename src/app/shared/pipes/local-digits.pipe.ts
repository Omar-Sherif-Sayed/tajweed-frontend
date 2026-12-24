import { Pipe, PipeTransform } from '@angular/core';
import { localDigits } from '@shared/utils/digits';

/**
 * A label that already holds digits (a recording's year, a source's date) in the interface's digits. Never for a
 * religious text, which is shown as its source writes it. Usage: `{{ name | localDigits: lang }}`.
 */
@Pipe({ name: 'localDigits' })
export class LocalDigitsPipe implements PipeTransform {
  /**
   * @param text the label
   * @param lang the interface language
   * @returns the label for display
   */
  transform(text: string | null | undefined, lang: string): string {
    return localDigits(text ?? '', lang);
  }
}
