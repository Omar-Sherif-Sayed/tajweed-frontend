import { TestBed } from '@angular/core/testing';
import { ApiClient } from '../api';
import { BookService } from './book.service';

describe('BookService', () => {
  it('asks for the books of one section, and for every book only when none is named', async () => {
    const asked: string[] = [];
    const api = { get: (path: string) => Promise.resolve(void asked.push(path)) };
    TestBed.configureTestingModule({ providers: [{ provide: ApiClient, useValue: api }] });
    const books = TestBed.inject(BookService);

    await books.getBooks('DUA');
    await books.getBooks(null);

    expect(asked).toEqual(['/v1/books?kind=DUA', '/v1/books']);
  });
});
