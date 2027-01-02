import { inject, Injectable } from '@angular/core';
import { DtoTopic, DtoTopicName, DtoTopicPassagePage, DtoTopicStation, DtoTopics } from '@shared/schema/response/topic';
import { ApiClient } from '../api';

/** The backend's `topic` area (F54): the subjects, their stations, and the ayahs whose explanation names them. */
@Injectable({ providedIn: 'root' })
export class TopicService {
  /** The backend. */
  private readonly api = inject(ApiClient);

  /**
   * The subjects, by group.
   *
   * @returns the groups
   */
  getTopics(): Promise<DtoTopics> {
    return this.api.get<DtoTopics>('/v1/topics');
  }

  /**
   * Every subject by its name alone, for a search by name.
   *
   * @returns the names
   */
  getNames(): Promise<readonly DtoTopicName[]> {
    return this.api.get<readonly DtoTopicName[]>('/v1/topics/names');
  }

  /**
   * A subject: its path, its books, and where its explanation names it in the mushaf.
   *
   * @param code the subject's code
   * @returns the subject
   */
  getTopic(code: string): Promise<DtoTopic> {
    return this.api.get<DtoTopic>(`/v1/topics/${encodeURIComponent(code)}`);
  }

  /**
   * A station whole: its ayahs, then its chapters.
   *
   * @param code the subject's code
   * @param position the station's place, from 1
   * @returns the station
   */
  getStation(code: string, position: string): Promise<DtoTopicStation> {
    return this.api.get<DtoTopicStation>(`/v1/topics/${encodeURIComponent(code)}/stations/${encodeURIComponent(position)}`);
  }

  /**
   * One page of the ayahs of a surah whose explanation names the subject.
   *
   * @param code the subject's code
   * @param surah the surah
   * @param page the page, from 0
   * @returns the page
   */
  getAyahs(code: string, surah: number, page = 0): Promise<DtoTopicPassagePage> {
    return this.api.get<DtoTopicPassagePage>(`/v1/topics/${encodeURIComponent(code)}/ayahs?surah=${surah}&page=${page}&size=10`);
  }
}
