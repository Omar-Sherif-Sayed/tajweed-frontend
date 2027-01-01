import { inject, Injectable } from '@angular/core';
import { DtoRadios } from '@shared/schema/response/radio';
import { ApiClient } from '../api';

/** The backend's `radio` area (F7). */
@Injectable({ providedIn: 'root' })
export class RadioService {
  /** The backend. */
  private readonly api = inject(ApiClient);

  /**
   * The Quran radio stations.
   *
   * @returns the stations and their credits
   */
  getRadios(): Promise<DtoRadios> {
    return this.api.get<DtoRadios>('/v1/radios');
  }
}
