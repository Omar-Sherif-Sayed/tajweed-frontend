import { inject, Injectable } from '@angular/core';
import { DtoLife, DtoLifePartNames, DtoLifePartPage, DtoLifePassage, DtoLives, LifePartName } from '@shared/schema/response/life';
import { ApiClient } from '../api';

/** The backend's `life` area («السير»): the prophets, the Seerah, the Companions with the Caliphs, and the scholars. */
@Injectable({ providedIn: 'root' })
export class LifeService {
  /** The backend. */
  private readonly api = inject(ApiClient);

  /**
   * Every life, by its part.
   *
   * @returns the parts
   */
  getLives(): Promise<DtoLives> {
    return this.api.get<DtoLives>('/v1/lives');
  }

  /**
   * Every life by its name alone, for a search by name.
   *
   * @returns the names
   */
  getNames(): Promise<readonly DtoLifePartNames[]> {
    return this.api.get<readonly DtoLifePartNames[]>('/v1/lives/names');
  }

  /**
   * A part with what its page shows.
   *
   * @param part the part
   * @returns the part
   */
  getPart(part: LifePartName): Promise<DtoLifePartPage> {
    return this.api.get<DtoLifePartPage>(`/v1/lives/${part}`);
  }

  /**
   * A life, whole.
   *
   * @param part its part
   * @param code its code
   * @returns the life
   */
  getLife(part: LifePartName, code: string): Promise<DtoLife> {
    return this.api.get<DtoLife>(`/v1/lives/${part}/${encodeURIComponent(code)}`);
  }

  /**
   * A place of the Quran with its text and its explanation.
   *
   * @param surah the surah
   * @param from the first ayah
   * @param to the last ayah
   * @returns the passage
   */
  getPassage(surah: number, from: number, to: number): Promise<DtoLifePassage> {
    return this.api.get<DtoLifePassage>(`/v1/lives/passages/${surah}/${from}/${to}`);
  }
}
