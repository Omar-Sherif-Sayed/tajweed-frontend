import { inject, Injectable } from '@angular/core';
import {
  DtoCollectionHadithPage,
  DtoHadith,
  DtoHadithBooks,
  DtoHadithCategories,
  DtoHadithCollections,
  DtoHadithExplanations,
  DtoHadithNameLists,
  DtoHadithPage,
  DtoHadithSearch,
  DtoHadithSummaryPage,
} from '@shared/schema/response/hadith';
import { ApiClient } from '../api';

/**
 * The backend's `hadith` area (F13): HadeethEnc's encyclopedia, used with its written permission of 2026-11-22, and
 * sunnah.com's collections, copied under its terms of 2026-12-07.
 */
@Injectable({ providedIn: 'root' })
export class HadithService {
  /** The backend. */
  private readonly api = inject(ApiClient);

  /**
   * The categories, as a tree through `parentId`.
   *
   * @returns the categories and the credit
   */
  getCategories(): Promise<DtoHadithCategories> {
    return this.api.get<DtoHadithCategories>('/v1/hadith-categories');
  }

  /**
   * The hadiths of a category and its sub-categories.
   *
   * @param id the category
   * @param page the page, from 0
   * @param size the page size
   * @returns the page
   */
  getCategoryHadiths(id: number, page = 0, size = 20): Promise<DtoHadithPage> {
    return this.api.get<DtoHadithPage>(`/v1/hadith-categories/${id}/hadiths?page=${page}&size=${size}`);
  }

  /**
   * One hadith, in Arabic and in the request's language when HadeethEnc publishes it.
   *
   * @param id the hadith
   * @returns the hadith
   */
  getHadith(id: number): Promise<DtoHadith> {
    return this.api.get<DtoHadith>(`/v1/hadiths/${id}`);
  }

  /**
   * sunnah.com's collections that have hadiths stored.
   *
   * @returns the collections and the credit
   */
  getCollections(): Promise<DtoHadithCollections> {
    return this.api.get<DtoHadithCollections>('/v1/hadith-collections');
  }

  /**
   * Searches the collections: words in Arabic or in English, or a hadith's number.
   *
   * @param q what is searched for
   * @param collection the collection searched in, or `null` for all
   * @param book the number of its book searched in, or `null` for all
   * @param page the page, from 0
   * @param size how many on a page
   * @returns the page
   */
  searchCollections(q: string, collection: string | null, book: string | null, page = 0, size = 10): Promise<DtoHadithSearch> {
    const params = new URLSearchParams({ q, page: String(page), size: String(size) });
    if (collection) {
      params.set('collection', collection);
    }
    if (collection && book) {
      params.set('book', book);
    }
    return this.api.get<DtoHadithSearch>(`/v1/hadith-collections/search?${params}`);
  }

  /**
   * What the books say of a hadith of the collections, each book apart.
   *
   * @param key the key the hadith gives as `explained`
   * @returns the explanations
   */
  getExplanations(key: number): Promise<DtoHadithExplanations> {
    return this.api.get<DtoHadithExplanations>(`/v1/hadith-collections/explanations/${key}`);
  }

  /**
   * The Names of Allah as the narrations of al-Tirmidhi and Ibn Majah list them.
   *
   * @returns the lists, each with its hadith whole
   */
  getNameLists(): Promise<DtoHadithNameLists> {
    return this.api.get<DtoHadithNameLists>('/v1/hadith-collections/names-of-allah');
  }

  /**
   * Searches the encyclopedia's titles and hadiths, in Arabic and in the request's language.
   *
   * @param q the words
   * @param category the category searched in, several, or `null` for all
   * @param page the page, from 0
   * @param size the page's size, 50 at most
   * @returns the page
   */
  searchEncyclopedia(q: string, category: number | readonly number[] | null, page = 0, size = 20): Promise<DtoHadithSummaryPage> {
    const params = new URLSearchParams({ q, page: String(page), size: String(size) });
    for (const id of category === null ? [] : [category].flat()) {
      params.append('category', String(id));
    }
    return this.api.get<DtoHadithSummaryPage>(`/v1/hadiths/search?${params}`);
  }

  /**
   * The books of a collection.
   *
   * @param name the collection's name
   * @returns the collection and its books
   */
  getCollectionBooks(name: string): Promise<DtoHadithBooks> {
    return this.api.get<DtoHadithBooks>(`/v1/hadith-collections/${encodeURIComponent(name)}/books`);
  }

  /**
   * One page of the hadiths of a book of a collection.
   *
   * @param name the collection's name
   * @param book the book's number
   * @param page the page, from 0
   * @param size the page size
   * @returns the page
   */
  getCollectionHadiths(name: string, book: string, page = 0, size = 20): Promise<DtoCollectionHadithPage> {
    return this.api.get<DtoCollectionHadithPage>(
      `/v1/hadith-collections/${encodeURIComponent(name)}/books/${encodeURIComponent(book)}/hadiths?page=${page}&size=${size}`,
    );
  }
}
