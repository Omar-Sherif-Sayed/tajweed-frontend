import { inject, Injectable } from '@angular/core';
import { DtoMosqueCell } from '@shared/schema/response/mosque';
import { ApiClient } from '../api';

/** The backend's mosques (F46), by half-degree square — never by the visitor's place. */
@Injectable({ providedIn: 'root' })
export class MosqueService {
  /** The API. */
  private readonly api = inject(ApiClient);

  /**
   * The mosques of a square.
   *
   * @param cell the square, `latIndex:lonIndex`
   * @returns the square and its mosques
   */
  getCell(cell: string): Promise<DtoMosqueCell> {
    return this.api.get<DtoMosqueCell>(`/v1/mosques?cell=${encodeURIComponent(cell)}`);
  }
}
