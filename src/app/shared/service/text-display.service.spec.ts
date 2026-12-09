import { TestBed } from '@angular/core/testing';
import { TextDisplayService } from './text-display.service';

describe('TextDisplayService', () => {
  beforeEach(() => localStorage.clear());

  it('shows the tashkeel by default, in every section', () => {
    const display = TestBed.inject(TextDisplayService);
    expect(display.shown('adhkar')).toBe(true);
    expect(display.shown('tafsir')).toBe(true);
  });

  it('lets a section hide it for itself, and the general setting apply to all again', () => {
    const display = TestBed.inject(TextDisplayService);
    display.setSection('virtues', false);
    expect(display.shown('virtues')).toBe(false);
    expect(display.shown('adhkar')).toBe(true);
    display.setAll(false);
    expect(display.shown('adhkar')).toBe(false);
    display.setAll(true);
    expect(display.shown('virtues')).toBe(true);
  });

  it('never hides it where the Quran inside is not marked yet: the hadith and the tafsirs', () => {
    const display = TestBed.inject(TextDisplayService);
    display.setAll(false);
    expect(display.switchable('hadith')).toBe(false);
    expect(display.shown('hadith')).toBe(true);
    expect(display.shown('tafsir')).toBe(true);
    expect(display.switchable('adhkar')).toBe(true);
  });

  it('keeps the choice on the device', () => {
    TestBed.inject(TextDisplayService).setSection('virtues', false);
    TestBed.resetTestingModule();
    expect(TestBed.inject(TextDisplayService).shown('virtues')).toBe(false);
  });

  it('changes the text size step by step, within its limits', () => {
    const display = TestBed.inject(TextDisplayService);
    display.resize(1);
    expect(display.scale()).toBe(1.125);
    for (let i = 0; i < 10; i++) {
      display.resize(-1);
    }
    expect(display.canShrink()).toBe(false);
    expect(display.scale()).toBe(0.75);
  });
});
