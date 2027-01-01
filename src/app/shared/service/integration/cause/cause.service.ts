import { inject, Injectable } from '@angular/core';
import { DtoAyahCauses } from '@shared/schema/response/cause';
import { ApiClient } from '@shared/service/integration/api';

/** The backend's `cause` area (F34): why an ayah was revealed, from named books. */
@Injectable({ providedIn: 'root' })
export class CauseService {
  /** The backend. */
  private readonly api = inject(ApiClient);

  /**
   * Why an ayah was revealed.
   *
   * @param surah the surah
   * @param ayah the ayah
   * @returns the books that speak of it, in Arabic
   */
  getAyahCauses(surah: number, ayah: number): Promise<DtoAyahCauses> {
    return this.api.get<DtoAyahCauses>(`/v1/surahs/${surah}/ayahs/${ayah}/causes`);
  }
}
