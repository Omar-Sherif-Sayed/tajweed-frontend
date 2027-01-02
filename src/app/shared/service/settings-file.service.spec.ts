import { TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { KeptKey } from '@shared/utils/kept';
import { LocalStore } from './local-store';
import { OpenedFile, SettingsFileService } from './settings-file.service';
import { StudyService } from './study.service';

/** What a visitor keeps is not lost: the storage, the tabs and the settings file (F47, RT-24). Every text here is made up. */
describe('what the visitor keeps', () => {
  const put = (key: KeptKey, value: unknown): void => localStorage.setItem('tajweed.' + key, JSON.stringify(value));
  const held = (key: KeptKey): unknown => JSON.parse(localStorage.getItem('tajweed.' + key) ?? 'null');
  const file = (data: object): string => JSON.stringify({ app: 'tajweed', version: 1, saved: '2027-01-02T08:00:00Z', data });
  const files = (): SettingsFileService => TestBed.inject(SettingsFileService);
  const opened = (data: object): OpenedFile => files().read(file(data))!;
  /** Another tab writes a value: this one hears of it, as the browser would tell it. */
  const otherTab = (key: KeptKey, value: unknown): void => {
    put(key, value);
    window.dispatchEvent(new StorageEvent('storage', { key: 'tajweed.' + key }));
  };
  /** The browser takes no text longer than this. */
  const refuseOver = (length: number): void => {
    const set = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, key: string, value: string): void {
      if (this === localStorage && value.length > length) {
        throw new DOMException('TEST', 'QuotaExceededError');
      }
      set.call(this, key, value);
    });
  };

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: [provideTranslateService()] });
  });
  afterEach(() => vi.restoreAllMocks());

  it('a change is made to what the device holds now, even when this tab has not heard of it', () => {
    put('tracker', { '2027-01-01': { fajr: true } });
    const study = TestBed.inject(StudyService);
    put('tracker', { '2027-01-01': { fajr: true, dhuhr: true } });
    study.toggle('2027-01-01', 'asr');
    expect(held('tracker')).toEqual({ '2027-01-01': { fajr: true, dhuhr: true, asr: true } });
    expect(study.tracker()).toEqual(held('tracker'));
    put('tracker', { '2027-01-01': { fajr: true, dhuhr: true, asr: true, isha: true } });
    study.toggle('2027-01-01', 'isha');
    expect((held('tracker') as Record<string, object>)['2027-01-01']).toHaveProperty('isha', true);
  });

  it('a change of another tab is shown, and a list cleared there is empty here', () => {
    const study = TestBed.inject(StudyService);
    otherTab('notes', { '1:1': 'TEST' });
    expect(study.notes()).toEqual({ '1:1': 'TEST' });
    localStorage.clear();
    window.dispatchEvent(new StorageEvent('storage', { key: null }));
    expect(study.notes()).toEqual({});
  });

  it('the range pressed is the one changed, whatever another tab removed before it', () => {
    const range = (surah: number): object => ({ surah, from: 1, to: 3, learned: '2027-01-01', reviews: 0 });
    put('hifz', [range(1), range(2), range(3)]);
    const study = TestBed.inject(StudyService);
    const [, second, third] = study.hifz();
    put('hifz', [range(2), range(3)]);
    study.reviewed(third);
    study.removeRange(second);
    study.removeRange(second);
    expect(held('hifz')).toEqual([{ ...range(3), reviews: 1 }]);
  });

  it('a note changed in two tabs keeps both texts; removing one that was changed elsewhere removes nothing', () => {
    const study = TestBed.inject(StudyService);
    study.saveNote(1, 1, 'TEST A');
    put('notes', { '1:1': 'TEST B' });
    study.saveNote(1, 1, 'TEST C', 'TEST A');
    expect(held('notes')).toEqual({ '1:1': 'TEST B\n\nTEST C' });
    put('notes', { '1:1': 'TEST D' });
    study.saveNote(1, 1, '', 'TEST C');
    expect(held('notes')).toEqual({ '1:1': 'TEST D' });
    study.saveNote(1, 1, '', 'TEST D');
    expect(held('notes')).toEqual({});
  });

  it('what the browser refuses is told, stays for this visit, and is in the file', () => {
    const study = TestBed.inject(StudyService);
    const store = TestBed.inject(LocalStore);
    study.saveNote(1, 1, 'TEST');
    expect(store.refused()).toBe(false);
    refuseOver(40);
    study.saveNote(1, 2, 'TEST '.repeat(20));
    study.saveNote(1, 3, 'TEST LAST');
    expect(store.refused()).toBe(true);
    expect(Object.keys(study.notes())).toEqual(['1:1', '1:2', '1:3']);
    expect(held('notes')).toEqual({ '1:1': 'TEST' });
    expect(Object.keys(JSON.parse(files().write().text).data.notes)).toEqual(['1:1', '1:2', '1:3']);
  });

  it('one broken value takes nothing else out of the file, and the file says it is not whole', () => {
    put('notes', { '1:1': 'TEST' });
    expect(files().write().whole).toBe(true);
    localStorage.setItem('tajweed.markers', '{"1:1":"rev');
    const { text, whole } = files().write();
    expect(whole).toBe(false);
    expect(JSON.parse(text).data.notes).toEqual({ '1:1': 'TEST' });
  });

  it('a file is read without changing anything; what is not ours, or holds nothing good, is refused', () => {
    put('notes', { '1:1': 'TEST' });
    const read = opened({ notes: { '1:1': 'X', '1:2': 'Y' }, markers: 'wrong', unknown: 1, _preferences: { lang: 'xx' } });
    expect(read.counts).toEqual([{ name: 'feature.f32', file: 2, here: 1 }]);
    expect(read.unread).toBe(3);
    expect(read.saved?.toISOString()).toBe('2027-01-02T08:00:00.000Z');
    expect(held('notes')).toEqual({ '1:1': 'TEST' });
    for (const text of ['', 'x', '{}', '[]', file({}), file({ notes: 3 }), '{"app":"tajweed","version":1,"data":[]}']) {
      expect(files().read(text), text).toBeNull();
    }
    expect(files().read('{"app":"tajweed","version":1,"data":{"notes":{"__proto__":"x","1:1":"Y"}}}')?.saved).toBeNull();
  });

  it('«add» keeps the settings of this device and takes those it has not', () => {
    put('textSize', 3);
    files().load(opened({ textSize: 0, hijriAdjust: 1, notes: { '1:1': 'TEST' } }), 'add');
    expect([held('textSize'), held('hijriAdjust'), held('notes')]).toEqual([3, 1, { '1:1': 'TEST' }]);
  });

  it('a load the browser refuses leaves every value as it was, and nothing to undo', () => {
    put('notes', { '1:1': 'TEST' });
    put('markers', { '1:1': 'review' });
    const before = JSON.stringify(Object.entries(localStorage).sort());
    refuseOver(60);
    for (const mode of ['add', 'replace'] as const) {
      expect(files().load(opened({ markers: { '1:2': 'reflect' }, khatma: null, notes: { '1:2': 'TEST '.repeat(30) } }), mode)).toBe(false);
      expect(JSON.stringify(Object.entries(localStorage).sort()), mode).toBe(before);
    }
    expect(files().canUndo()).toBe(false);
  });

  it('a load waits for its copy: without it nothing is written', () => {
    put('notes', { '1:1': 'TEST' });
    const set = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, key: string, value: string): void {
      if (this === sessionStorage) {
        throw new DOMException('TEST', 'QuotaExceededError');
      }
      set.call(this, key, value);
    });
    expect(files().load(opened({ notes: {} }), 'replace')).toBe(false);
    expect(held('notes')).toEqual({ '1:1': 'TEST' });
  });

  it('«undo» brings back what was there, joined with what was written since, and can be done once', () => {
    put('notes', { '1:1': 'TEST' });
    put('textSize', 3);
    expect(files().load(opened({ notes: { '2:1': 'FILE' }, seerah: ['x'] }), 'replace')).toBe(true);
    expect([held('notes'), held('textSize'), held('seerah')]).toEqual([{ '2:1': 'FILE' }, null, ['x']]);
    TestBed.inject(StudyService).saveNote(3, 1, 'AFTER');
    expect(files().undo()).toBe(true);
    expect(held('notes')).toEqual({ '1:1': 'TEST', '2:1': 'FILE', '3:1': 'AFTER' });
    expect([held('textSize'), held('seerah')]).toEqual([3, null]);
    expect(files().canUndo()).toBe(false);
    expect(files().undo()).toBe(false);
  });
});
