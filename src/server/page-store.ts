/** A page the server has made. */
export interface MadePage {
  /** Its status. */
  readonly status: number;
  /** Its headers. */
  readonly headers: readonly (readonly [string, string])[];
  /** The page pressed (gzip): it takes little memory, and is not pressed again for each visitor. */
  readonly body: Uint8Array<ArrayBuffer>;
  /** Whether it is whole, and may be given to the visitors who come after. */
  readonly whole: boolean;
}

/** A page as it is kept. */
interface KeptPage {
  /** The page. */
  readonly page: MadePage;
  /** When its making began, in milliseconds: what it says is never newer than that. */
  readonly made: number;
}

/** A page for a visitor. */
export interface ReadyPage {
  /** The page. */
  readonly page: MadePage;
  /** How old it is, in milliseconds; 0 when it was made now. */
  readonly age: number;
}

/** How long, and how much, the server keeps. */
export interface PageLimits {
  /** Until this age, in milliseconds, a page is given as it is; after it, a new one is made behind the visitor's back. */
  readonly renewAfter: number;
  /** From this age, in milliseconds, a page is never given. */
  readonly longest: number;
  /** The most memory for all the pages, in bytes. */
  readonly room: number;
}

/** The limits of the site: a correction of a text reaches everyone within ten minutes. */
export const PAGE_LIMITS: PageLimits = { renewAfter: 5 * 60_000, longest: 10 * 60_000, room: 64 * 1024 * 1024 };

/** What a kept page takes beside its body: its name, its headers. A generous guess. */
const BESIDE_THE_BODY = 2048;

/**
 * The pages the server keeps ready (`RT-20`, 2026-12-31). Every visitor is shown the same page, so it is drawn once and
 * given to all of them for some minutes, in place of being drawn again for each.
 *
 * It lives in the memory of this process only: a restart empties it.
 */
export class PageStore {
  /** The pages by name; the one asked for the longest ago first. */
  private readonly kept = new Map<string, KeptPage>();

  /** The pages being made now, by name. */
  private readonly making = new Map<string, Promise<MadePage | null>>();

  /** The memory the pages take, in bytes. */
  private used = 0;

  /**
   * An empty store.
   *
   * @param limits how long and how much it keeps
   * @param now the clock
   */
  constructor(
    private readonly limits: PageLimits = PAGE_LIMITS,
    private readonly now: () => number = Date.now,
  ) {}

  /**
   * The page of a name: the one kept, or the one being made for another visitor, or a new one.
   *
   * A visitor who waited for another's page and found it not whole gets one of their own: what failed for one (their
   * limit of questions was used up) need not fail for the next.
   *
   * @param name everything the page depends on
   * @param make makes the page; `null` when there is none
   * @returns the page and its age, or `null`
   */
  async page(name: string, make: () => Promise<MadePage | null>): Promise<ReadyPage | null> {
    const kept = this.kept.get(name);
    if (kept) {
      const age = this.now() - kept.made;
      this.drop(name);
      if (age < this.limits.longest) {
        // Put back last: it was asked for now.
        this.keep(name, kept);
        if (age >= this.limits.renewAfter && !this.making.has(name)) {
          // A failure keeps the old page, until it is too old.
          this.make(name, make).catch(() => undefined);
        }
        return { page: kept.page, age };
      }
    }
    const others = this.making.get(name);
    if (others) {
      const page = await others.catch(() => null);
      if (page?.whole) {
        return { page, age: 0 };
      }
    }
    const page = await this.make(name, make);
    return page && { page, age: 0 };
  }

  /**
   * Makes a page, tells the others who ask for it meanwhile, and keeps it when it is whole.
   *
   * @param name its name
   * @param make makes it
   * @returns the page
   */
  private async make(name: string, make: () => Promise<MadePage | null>): Promise<MadePage | null> {
    const made = this.now();
    const making = make();
    this.making.set(name, making);
    try {
      const page = await making;
      if (page?.whole) {
        this.drop(name);
        this.keep(name, { page, made });
      }
      return page;
    } finally {
      if (this.making.get(name) === making) {
        this.making.delete(name);
      }
    }
  }

  /**
   * Keeps a page, and lets the ones not asked for the longest go until all fit.
   *
   * @param name its name
   * @param kept the page
   */
  private keep(name: string, kept: KeptPage): void {
    this.kept.set(name, kept);
    this.used += kept.page.body.length + BESIDE_THE_BODY;
    for (const oldest of this.kept.keys()) {
      if (this.used <= this.limits.room) {
        break;
      }
      this.drop(oldest);
    }
  }

  /**
   * Lets a page go.
   *
   * @param name its name
   */
  private drop(name: string): void {
    const kept = this.kept.get(name);
    if (kept) {
      this.kept.delete(name);
      this.used -= kept.page.body.length + BESIDE_THE_BODY;
    }
  }
}

/**
 * Passes a page through a press, or back out of it.
 *
 * @param body the page
 * @param through the press
 * @returns the result
 */
async function passed(body: ReadableStream | null, through: CompressionStream | DecompressionStream): Promise<Uint8Array<ArrayBuffer>> {
  return body ? new Uint8Array(await new Response(body.pipeThrough(through)).arrayBuffer()) : new Uint8Array();
}

/**
 * A kept page as it was before it was pressed, for the rare visitor whose browser does not read gzip.
 *
 * @param page the page
 * @returns its bytes
 */
export function opened(page: MadePage): Promise<Uint8Array<ArrayBuffer>> {
  return passed(new Response(page.body).body, new DecompressionStream('gzip'));
}

/**
 * A page made by Angular, as the store takes it.
 *
 * @param response Angular's answer
 * @param whole whether every answer the page asked for came
 * @returns the page; only one with the status 200 is whole
 */
export async function madePage(response: Response, whole: boolean): Promise<MadePage> {
  return {
    status: response.status,
    headers: [...response.headers],
    body: await passed(response.body, new CompressionStream('gzip')),
    whole: whole && response.status === 200,
  };
}
