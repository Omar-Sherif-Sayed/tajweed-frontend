import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { startWith } from 'rxjs';
import { SECTION_GROUPS, Section, sectionLink } from '@shared/constants/sections';
import { SettingsService } from '@shared/service/settings.service';
import { GuidePart, guideLines } from '@shared/utils/guide-text';
import { GuidePictureComponent } from './guide-picture';
import { GUIDE_PICTURES } from './guide-pictures';

/** A section as the guide explains it. */
interface ExplainedSection {
  /** The section. */
  readonly section: Section;
  /** Where its name leads. */
  readonly link: string[] | null;
  /** What it offers. */
  readonly what: readonly GuidePart[];
  /** How to use it, step by step. */
  readonly steps: readonly (readonly GuidePart[])[];
}

/**
 * «دليل الاستخدام» (F53): every section that works on the web, in the order of «كل الأقسام», with what it offers and how to
 * use it; then the sections that are not ready yet, each with its reason. The names of the buttons are taken from the
 * interface itself (`guideLines`), so the guide always calls a button what the page calls it.
 */
@Component({
  host: { class: 'design-page' },
  selector: 'tj-guide',
  imports: [TranslatePipe, RouterLink, GuidePictureComponent],
  templateUrl: './guide.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GuideComponent {
  /** The interface language. */
  private readonly settings = inject(SettingsService);

  /** The interface texts. */
  private readonly translate = inject(TranslateService);

  /** Fires when the texts of another language are shown. */
  private readonly shownLanguage = toSignal(this.translate.onLangChange.pipe(startWith(null)));

  /** The interface language's code. */
  protected readonly lang = computed(() => this.settings.preferences().lang);

  /** The groups that have a working section, with their sections explained. */
  protected readonly groups = computed(() => {
    this.shownLanguage();
    return SECTION_GROUPS.map((g) => ({
      id: g.id,
      sections: g.sections.filter((s) => s.state === 'ready' || s.state === 'inside').map((s) => this.explain(s)),
    })).filter((g) => g.sections.length > 0);
  });

  /** The sections that have a drawing. */
  protected readonly pictures = GUIDE_PICTURES;

  /** The sections that are not ready yet, or are only on the phones. */
  protected readonly others = SECTION_GROUPS.flatMap((g) => g.sections).filter((s) => s.state === 'waiting' || s.state === 'phones');

  /**
   * Explains a section.
   *
   * @param section the section
   * @returns what it offers and its steps
   */
  private explain(section: Section): ExplainedSection {
    const [what, ...steps] = guideLines(this.translate.instant(`guide.${section.id}`), (key) => this.translate.instant(key));
    return { section, link: sectionLink(this.lang(), section), what, steps };
  }
}
