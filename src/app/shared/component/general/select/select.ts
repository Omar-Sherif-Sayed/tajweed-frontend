import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { IconComponent } from '@shared/component/general/icon/icon';
import { matchesSearch } from '@shared/utils/search-key';

/** One choice of a {@link SelectComponent}. */
export interface SelectOption {
  /** What is chosen. */
  readonly value: string | number;
  /** What is shown, and searched — or a text key, for a list whose labels are {@link SelectComponent.translated}. */
  readonly label: string;
  /** The text key's parameters, e.g. `{ n: '٣' }`. */
  readonly params?: Record<string, unknown>;
  /** Shown after the label, never translated — e.g. « ✓» on the country's own prayer-time method. */
  readonly suffix?: string;
}

/** Where an open list stands on the screen, in pixels. */
interface ListPlace {
  /** From the top, when it opens downwards. */
  readonly top: number | null;
  /** From the bottom, when it opens upwards. */
  readonly bottom: number | null;
  /** From the left. */
  readonly left: number;
  /** Its width. */
  readonly width: number;
  /** How high its options may be together. */
  readonly height: number;
}

/** The height of an open list with all the options it can show, its search box and its frame. */
const LIST_HEIGHT = 312;

/** Each element of the page gets its own ids for the list and its options. */
let nextId = 0;

/**
 * The application's drop-down list (the author, 2026-12-01: «عاوز اي drop down list يبقي فيها search»): a button with
 * the current choice that opens the list with a search box on top. The search ignores tashkeel, the forms of alef and
 * the digits' script ({@link matchesSearch}). Keys: ↓ ↑ to move, Enter to choose, Escape to close; a click outside
 * closes it. The list is a `listbox` and the search box its `combobox`, so screen readers announce both.
 */
@Component({
  selector: 'tj-select',
  imports: [TranslatePipe, IconComponent],
  template: `
    @let c = current();
    @let chosen = c ? (translated() ? (c.label | translate: c.params) : c.label) + (c.suffix ?? '') : '';
    <button
      #trigger
      type="button"
      class="flex w-full items-center justify-between gap-2 rounded-lg border border-border bg-surface px-2 py-1 text-start text-ink"
      [attr.aria-label]="label() ? label() + (chosen && ': ' + chosen) : null"
      aria-haspopup="listbox"
      [attr.aria-expanded]="open()"
      [disabled]="disabled()"
      (click)="toggle()"
    >
      <span class="truncate">{{ chosen }}</span>
      <tj-icon name="down" class="size-4 shrink-0 text-muted" />
    </button>
    @if (open()) {
      <div
        class="fixed z-50 rounded-xl border border-border bg-surface p-2 shadow-lg"
        [style.top.px]="place().top"
        [style.bottom.px]="place().bottom"
        [style.left.px]="place().left"
        [style.width.px]="place().width"
      >
        <input
          #search
          type="search"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded="true"
          [attr.aria-controls]="listId"
          [attr.aria-activedescendant]="active() >= 0 ? optionId(active()) : null"
          [attr.aria-label]="'common.search' | translate"
          [placeholder]="'common.search' | translate"
          class="w-full rounded-lg border border-border bg-page px-2 py-1 text-sm text-ink"
          [value]="query()"
          (input)="type($any($event.target).value)"
          (keydown)="key($event)"
        />
        <ul [id]="listId" role="listbox" [attr.aria-label]="label() || null" class="mt-1 overflow-y-auto" [style.max-height.px]="place().height">
          @for (o of shown(); track o.value; let i = $index) {
            <li
              [id]="optionId(i)"
              role="option"
              [attr.aria-selected]="o.value === value()"
              class="cursor-pointer content-center rounded-md px-2 py-1 text-sm text-ink pointer-coarse:min-h-11"
              [class.bg-dotsoft]="i === active()"
              [class.font-bold]="o.value === value()"
              (mousedown)="$event.preventDefault()"
              tabindex="-1"
              (click)="choose(o)"
              (keydown.enter)="choose(o)"
              (mouseenter)="active.set(i)"
            >
              {{ translated() ? (o.label | translate: o.params) : o.label }}{{ o.suffix ?? '' }}
            </li>
          } @empty {
            <li class="px-2 py-1 text-sm text-muted">{{ 'common.noMatch' | translate }}</li>
          }
        </ul>
      </div>
    }
  `,
  host: {
    class: 'relative inline-block',
    '(document:click)': 'outside($event)',
    '(window:resize)': 'measure()',
    '(window:scroll)': 'measure()',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SelectComponent {
  /** The choices, in their order. */
  readonly options = input.required<readonly SelectOption[]>();

  /** The current choice. */
  readonly value = input<string | number | null>(null);

  /** The accessible name of the list, when no visible label is next to it. */
  readonly label = input('');

  /** Whether it can be opened. */
  readonly disabled = input(false);

  /** Whether the labels are text keys, shown and searched in the interface language. */
  readonly translated = input(false);

  /** Emitted with the value chosen. */
  readonly valueChange = output<string | number>();

  /** This element. */
  private readonly host = inject(ElementRef<HTMLElement>);

  /** The interface texts, for searching translated labels. */
  private readonly translate = inject(TranslateService);

  /** The button. */
  private readonly trigger = viewChild<ElementRef<HTMLButtonElement>>('trigger');

  /** The search box, focused when the list opens. */
  private readonly searchBox = viewChild<ElementRef<HTMLInputElement>>('search');

  /** The id of the list. */
  protected readonly listId = `tj-select-${nextId++}`;

  /** Whether the list is open. */
  protected readonly open = signal(false);

  /** What the visitor typed. */
  protected readonly query = signal('');

  /** Where the open list stands on the screen: under the button or above it, never past the screen's edges. */
  protected readonly place = signal<ListPlace>({ top: 0, bottom: null, left: 0, width: 0, height: 256 });

  /** The option under the keyboard or the mouse, in the shown list. */
  protected readonly active = signal(-1);

  /** The current choice's option. */
  protected readonly current = computed(() => this.options().find((o) => o.value === this.value()));

  /** The options that match the search. */
  protected readonly shown = computed(() => this.options().filter((o) => matchesSearch(this.text(o), this.query())));

  /**
   * The text of an option as the visitor sees it.
   *
   * @param o - the option
   * @returns its label, translated when the labels are text keys
   */
  private text(o: SelectOption): string {
    return this.translated() ? String(this.translate.instant(o.label, o.params)) : o.label;
  }

  /**
   * The id of a shown option.
   *
   * @param i - its place in the shown list
   * @returns the id
   */
  protected optionId(i: number): string {
    return `${this.listId}-${i}`;
  }

  /** Opens or closes the list; opening clears the search and puts the current choice under the keyboard. */
  protected toggle(): void {
    if (this.open()) {
      this.close(false);
      return;
    }
    this.query.set('');
    this.active.set(this.options().findIndex((o) => o.value === this.value()));
    this.open.set(true);
    this.measure();
    setTimeout(() => {
      this.searchBox()?.nativeElement.focus();
      document.getElementById(this.optionId(Math.max(0, this.active())))?.scrollIntoView({ block: 'nearest' });
    });
  }

  /**
   * Filters the list as the visitor types.
   *
   * @param text - the search box's text
   */
  protected type(text: string): void {
    this.query.set(text);
    this.active.set(this.shown().length ? 0 : -1);
  }

  /**
   * The keys of the search box.
   *
   * @param e - the key
   */
  protected key(e: KeyboardEvent): void {
    const n = this.shown().length;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (n) {
        const step = e.key === 'ArrowDown' ? 1 : -1;
        this.active.set((Math.max(this.active(), step === 1 ? -1 : 0) + step + n) % n);
        document.getElementById(this.optionId(this.active()))?.scrollIntoView({ block: 'nearest' });
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const o = this.shown()[this.active()];
      if (o) {
        this.choose(o);
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      // Only the list: a sheet it stands in closes with Escape too.
      e.stopPropagation();
      this.close(true);
    } else if (e.key === 'Tab') {
      this.close(false);
    }
  }

  /**
   * Chooses an option and closes the list.
   *
   * @param o - the option
   */
  protected choose(o: SelectOption): void {
    if (o.value !== this.value()) {
      this.valueChange.emit(o.value);
    }
    this.close(true);
  }

  /**
   * Places the open list under its button: as wide as the button and at least 14rem, at most the screen less 1rem;
   * aligned with the button's start edge (its right edge in a right-to-left page) and moved back inside the screen.
   * Where the screen ends too soon under the button and has more room above it, the list opens upwards.
   */
  protected measure(): void {
    const button = this.trigger()?.nativeElement;
    if (!this.open() || !button) {
      return;
    }
    const r = button.getBoundingClientRect();
    const screen = document.documentElement.clientWidth;
    const width = Math.min(Math.max(r.width, 224), screen - 16);
    const rtl = getComputedStyle(button).direction === 'rtl';
    const wanted = rtl ? r.right - width : r.left;
    const left = Math.max(8, Math.min(wanted, screen - width - 8));
    const high = document.documentElement.clientHeight;
    const below = high - r.bottom - 12;
    const above = r.top - 12;
    const up = below < LIST_HEIGHT && above > below;
    // What the search box and the frame take of the room.
    const height = Math.max(96, Math.min(256, (up ? above : below) - (LIST_HEIGHT - 256)));
    this.place.set({ top: up ? null : r.bottom + 4, bottom: up ? high - r.top + 4 : null, left, width, height });
  }

  /**
   * Closes the list when the page is clicked outside it.
   *
   * @param e - the click
   */
  protected outside(e: MouseEvent): void {
    if (this.open() && !this.host.nativeElement.contains(e.target as Node)) {
      this.close(false);
    }
  }

  /**
   * Closes the list.
   *
   * @param focusButton - whether the focus goes back to the button (after a choice or Escape)
   */
  private close(focusButton: boolean): void {
    this.open.set(false);
    if (focusButton) {
      this.trigger()?.nativeElement.focus();
    }
  }
}
