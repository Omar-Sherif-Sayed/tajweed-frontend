import { DOCUMENT } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { computed, DestroyRef, effect, inject, Injectable, REQUEST, RESPONSE_INIT, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Meta, Title } from '@angular/platform-browser';
import { NavigationEnd, Router } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { filter, map } from 'rxjs';
import { LANGUAGES } from '@shared/constants/languages';
import { sectionOf } from '@shared/constants/page-sections';
import { SECTION_GROUPS } from '@shared/constants/sections';
import { guideLines } from '@shared/utils/guide-text';
import { SettingsService } from './settings.service';

/** What a page says of itself. */
export interface PageOf {
  /** Its own name: a surah's, a book's chapter; empty while it is not known. An address that does not exist needs none. */
  readonly name?: () => string | null | undefined;
  /** Why its content did not come, or `null`. */
  readonly error?: () => unknown;
  /** Whether it is the page of an address that does not exist. */
  readonly missing?: boolean;
}

/** The part of an address that chooses another content, and so belongs to it: which book a chapter is of (`?list=nawawi`). */
const CONTENT_PARAMETER = 'list';

/**
 * What the head of every page says, on the server as in the browser: its title (its own name, its section, the application),
 * a description in the guide's words, its one address (`canonical`) and the same page in the other languages (`hreflang`).
 * A page whose content does not exist is answered with 404, and one whose content could not be read now with 503, so that a
 * search engine keeps neither.
 */
@Injectable({ providedIn: 'root' })
export class PageHead {
  /** The page. */
  private readonly document = inject(DOCUMENT);

  /** The incoming request — on the server only. */
  private readonly request = inject(REQUEST, { optional: true });

  /** The server's answer — on the server only. */
  private readonly response = inject(RESPONSE_INIT, { optional: true });

  /** The language in use. */
  private readonly settings = inject(SettingsService);

  /** The interface texts. */
  private readonly translate = inject(TranslateService);

  /** The page's title. */
  private readonly title = inject(Title);

  /** The page's description. */
  private readonly meta = inject(Meta);

  /** The address shown, without the site; empty before the first page. */
  private readonly url = toSignal(
    inject(Router).events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
    ),
    { initialValue: '' },
  );

  /** What the page shown says of itself, or `null` for the page of a section. */
  private readonly page = signal<PageOf | null>(null);

  /** The path under the language and the content chosen in it: the same for every address of one content. */
  private readonly address = computed(() => {
    const url = new URL(this.url(), 'http://site');
    const list = url.searchParams.get(CONTENT_PARAMETER);
    const [, lang, ...rest] = url.pathname.split('/');
    return { lang, rest: rest.join('/'), query: list ? `?${CONTENT_PARAMETER}=${encodeURIComponent(list)}` : '' };
  });

  /** The status the server answers with, or `null` when all is well. */
  private readonly status = computed(() => {
    const page = this.page();
    if (page?.missing) {
      return 404;
    }
    const error = page?.error?.();
    return error ? (error instanceof HttpErrorResponse && [400, 404].includes(error.status) ? 404 : 503) : null;
  });

  /** Writes the head again whenever one of these changes. */
  constructor() {
    effect(() => {
      if (this.url()) {
        this.writeWords();
      }
    });
    effect(() => {
      if (this.url()) {
        this.writeAddresses();
      }
    });
  }

  /**
   * Shows what a page says of itself, until another takes its place.
   *
   * @param page the page
   * @returns what takes it away again
   */
  show(page: PageOf): () => void {
    untracked(() => this.page.set(page));
    return () => this.page.update((shown) => (shown === page ? null : shown));
  }

  /** Writes the title and the description, and sets the server's answer. */
  private writeWords(): void {
    // The language is read here, so that the texts follow it.
    const lang = this.settings.preferences().lang;
    const text = (key: string): string => this.translate.instant(key);
    const page = this.page();
    const status = this.status();
    const section = status ? undefined : sectionOf(this.address().rest);
    const name = status === 404 ? text('notFound.title') : page?.name?.()?.replace(/\s+/g, ' ').trim();
    const app = text('app.name');
    this.title.setTitle(
      name || section ? [name, section && text(section.title), app].filter(Boolean).join(' - ') : `${app} - ${text('app.tagline')}`,
    );
    const words = section?.guide
      ? guideLines(text(section.guide), text)[0].map((p) => p.text).join('')
      : `${text('app.tagline')}: ${SECTION_GROUPS.map((g) => text(`sections.group.${g.id}`)).join(lang === 'ar' ? '، ' : ' · ')}`;
    this.meta.updateTag({ name: 'description', content: name && section ? `${name} - ${words}` : words });
    if (this.response && status) {
      this.response.status = status;
    }
  }

  /** Writes the page's one address and the same page in the other languages; none for a page that does not exist. */
  private writeAddresses(): void {
    const { rest, query } = this.address();
    this.document.head.querySelectorAll('link[rel="canonical"], link[rel="alternate"][hreflang]').forEach((l) => l.remove());
    if (this.status()) {
      return;
    }
    const origin = new URL(this.request?.url ?? this.document.location?.href ?? 'http://localhost/').origin;
    const add = (attributes: Readonly<Record<string, string>>): void => {
      const link = this.document.createElement('link');
      Object.entries(attributes).forEach(([key, value]) => link.setAttribute(key, value));
      this.document.head.appendChild(link);
    };
    const shown = this.address().lang;
    add({ rel: 'canonical', href: `${origin}${shown ? `/${shown}/${rest}` : '/'}${query}` });
    for (const l of LANGUAGES) {
      add({ rel: 'alternate', hreflang: l.code, href: `${origin}/${l.code}/${rest}${query}` });
    }
    add({ rel: 'alternate', hreflang: 'x-default', href: `${origin}/` });
  }
}

/**
 * Gives the head of the page what this component's page says of itself, as long as the component is shown. Called while the
 * component is built.
 *
 * @param page the page's name, and the error of the request its content comes with
 */
export function describePage(page: PageOf): void {
  inject(DestroyRef).onDestroy(inject(PageHead).show(page));
}
