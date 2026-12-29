import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BookPlaceService } from './book-place.service';

describe('BookPlaceService', () => {
  beforeEach(() => localStorage.removeItem('tajweed.books'));
  afterEach(() => localStorage.removeItem('tajweed.books'));

  it('keeps one place for each book on the device, the last read first', () => {
    localStorage.setItem('tajweed.books', JSON.stringify({ A: { chapter: 1, title: 'one', item: null, at: 1 } }));
    const service = TestBed.inject(BookPlaceService);
    expect(service.recent()).toEqual([]);
    TestBed.inject(ApplicationRef).tick();
    expect(service.recent().map((p) => p.book)).toEqual(['A']);
    service.keep('B', { chapter: 2, title: 'two', item: 5 });
    service.keep('B', { chapter: 3, title: 'three', item: null });
    expect(service.recent().map((p) => [p.book, p.chapter])).toEqual([['B', 3], ['A', 1]]);
    expect(Object.keys(JSON.parse(localStorage.getItem('tajweed.books')!))).toEqual(['A', 'B']);
  });
});
