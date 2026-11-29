import { DtoCredit } from './credit';

/** A mosque, as OpenStreetMap maps it (`/v1/mosques`). */
export interface DtoMosque {
  /** OpenStreetMap's element type. */
  readonly osmType: 'node' | 'way' | 'relation';
  /** OpenStreetMap's id. */
  readonly osmId: number;
  /** Its name as mapped, or `null`. */
  readonly name: string | null;
  /** Its Arabic name as mapped, or `null`. */
  readonly nameAr: string | null;
  /** Latitude. */
  readonly latitude: number;
  /** Longitude. */
  readonly longitude: number;
}

/** The mosques of a half-degree square. */
export interface DtoMosqueCell {
  /** The square, `latIndex:lonIndex`. */
  readonly cell: string;
  /** When OpenStreetMap was asked. */
  readonly fetchedAt: string;
  /** Its mosques. */
  readonly mosques: readonly DtoMosque[];
  /** © OpenStreetMap contributors, and the ODbL. */
  readonly credit: DtoCredit;
}
