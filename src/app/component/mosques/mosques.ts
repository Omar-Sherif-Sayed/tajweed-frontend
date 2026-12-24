import { afterNextRender, ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { PlaceFormComponent } from '@shared/component/business/place-form/place-form';
import { DtoCredit } from '@shared/schema/response/credit';
import { DtoMosque } from '@shared/schema/response/mosque';
import { MosqueService } from '@shared/service/integration/mosque/mosque.service';
import { PrayerSettings } from '@shared/service/prayer/prayer-settings.service';
import { SettingsService } from '@shared/service/settings.service';
import { bearing, cellsAround, compassPoint, distanceKm } from '@shared/utils/mosques';
import { intlLocale } from '@shared/utils/digits';

/** A mosque with its distance and direction from the visitor. */
interface NearMosque {
  /** The mosque. */
  readonly mosque: DtoMosque;
  /** Kilometres away. */
  readonly km: number;
  /** The compass point it lies towards. */
  readonly point: string;
}

/** The answer of the four squares, merged. */
interface Around {
  /** Every mosque of the squares. */
  readonly mosques: readonly DtoMosque[];
  /** OpenStreetMap's credit and the licence. */
  readonly credit: DtoCredit;
}

/** How many of the nearest are listed. */
const SHOWN = 30;

/**
 * Nearby mosques (F46, design 3) — the author's choice of 2026-11-29: from our server, which respects every term
 * (`tajweed-docs/docs/data-sources/candidates-2026-11-27.md` §3). The place is the one the prayer times use, kept on
 * the device; only the four half-degree squares around it are asked of the backend, and the distances and directions
 * are measured here. A list, not a map: no tiles are fetched from OpenStreetMap. © OpenStreetMap contributors, ODbL.
 */
@Component({
  host: { class: 'design-page' },
  selector: 'tj-mosques',
  imports: [TranslatePipe, PlaceFormComponent],
  templateUrl: './mosques.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MosquesComponent {
  /** The place, shared with the prayer times. */
  protected readonly prayer = inject(PrayerSettings);

  /** The backend's mosques. */
  private readonly mosques = inject(MosqueService);

  /** The interface language. */
  private readonly settings = inject(SettingsService);

  /** Whether the page is in the browser (the place is kept there). */
  protected readonly ready = signal(false);

  /** The squares around the place. */
  private readonly cells = computed(() => {
    const p = this.prayer.place();
    return p ? cellsAround(p.lat, p.lng) : [];
  });

  /**
   * The visitor's own square, asked first: the first visit to an area waits for OpenStreetMap (a minute or more in a
   * city), so the nearest mosques appear before the neighbouring squares arrive.
   */
  protected readonly home = injectQuery(() => ({
    queryKey: ['mosques', this.cells()[0]],
    queryFn: () => this.mosques.getCell(this.cells()[0]),
    enabled: this.ready() && this.cells().length > 0,
    staleTime: 60 * 60 * 1000,
  }));

  /** The neighbouring squares, asked once the visitor's own has arrived (the backend asks OpenStreetMap one at a time). */
  protected readonly around = injectQuery(() => ({
    queryKey: ['mosques-around', this.cells().slice(1).join(',')],
    queryFn: async (): Promise<Around | null> => {
      const answers = await Promise.allSettled(this.cells().slice(1).map((c) => this.mosques.getCell(c)));
      const ok = answers.flatMap((a) => (a.status === 'fulfilled' ? [a.value] : []));
      return ok.length ? { mosques: ok.flatMap((c) => c.mosques), credit: ok[0].credit } : null;
    },
    enabled: this.home.isSuccess() && this.cells().length > 1,
    staleTime: 60 * 60 * 1000,
  }));

  /** The nearest mosques, nearest first. */
  protected readonly nearest = computed<NearMosque[]>(() => {
    const p = this.prayer.place();
    const all = [...(this.home.data()?.mosques ?? []), ...(this.around.data()?.mosques ?? [])];
    if (!p) {
      return [];
    }
    return all
      .map((m) => ({
        mosque: m,
        km: distanceKm(p.lat, p.lng, m.latitude, m.longitude),
        point: compassPoint(bearing(p.lat, p.lng, m.latitude, m.longitude)),
      }))
      .sort((a, b) => a.km - b.km)
      .slice(0, SHOWN);
  });

  /** The interface language's code. */
  protected readonly lang = computed(() => this.settings.preferences().lang);

  /** Marks the page as in the browser. */
  constructor() {
    afterNextRender(() => this.ready.set(true));
  }

  /**
   * A mosque's name as mapped: the Arabic name in Arabic when it is mapped, otherwise the name.
   *
   * @param m the mosque
   * @returns its name, or `null` when it has none
   */
  protected nameOf(m: DtoMosque): string | null {
    return this.lang() === 'ar' ? (m.nameAr ?? m.name) : (m.name ?? m.nameAr);
  }

  /**
   * A distance in the interface language: metres under a kilometre, otherwise kilometres.
   *
   * @param km kilometres
   * @returns the distance, formatted
   */
  protected distance(km: number): string {
    return km < 1
      ? new Intl.NumberFormat(intlLocale(this.lang()), { style: 'unit', unit: 'meter', maximumFractionDigits: 0 }).format(Math.round(km * 100) * 10)
      : new Intl.NumberFormat(intlLocale(this.lang()), { style: 'unit', unit: 'kilometer', maximumFractionDigits: 1 }).format(km);
  }

  /**
   * A mosque's page on OpenStreetMap (opened only when the visitor follows the link).
   *
   * @param m the mosque
   * @returns the address
   */
  protected osmUrl(m: DtoMosque): string {
    return `https://www.openstreetmap.org/${m.osmType}/${m.osmId}`;
  }
}
