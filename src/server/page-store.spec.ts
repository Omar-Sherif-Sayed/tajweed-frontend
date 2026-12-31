import { MadePage, madePage, opened, PageStore } from './page-store';

/** A page of a number of bytes. */
const pageOf = (text: string, whole = true): MadePage => ({ status: whole ? 200 : 503, headers: [], body: new TextEncoder().encode(text), whole });

describe('PageStore', () => {
  let time = 0;
  const limits = { renewAfter: 5, longest: 10, room: 1_000_000 };
  const said = (ready: { page: MadePage } | null): string | undefined => (ready ? new TextDecoder().decode(ready.page.body) : undefined);

  beforeEach(() => (time = 0));

  it('draws a page once, and gives it with its age', async () => {
    const store = new PageStore(limits, () => time);
    const make = vi.fn(() => Promise.resolve(pageOf('one')));
    expect(await store.page('a', make)).toMatchObject({ age: 0 });
    time = 4;
    expect(await store.page('a', make)).toMatchObject({ age: 4 });
    expect(await store.page('b', make)).toMatchObject({ age: 0 });
    expect(make).toHaveBeenCalledTimes(2);
  });

  it('gives the old page while the new one is made, and never one that is too old', async () => {
    const store = new PageStore(limits, () => time);
    await store.page('a', () => Promise.resolve(pageOf('first')));
    time = 6;
    expect(said(await store.page('a', () => Promise.resolve(pageOf('second'))))).toBe('first');
    await vi.waitFor(async () => expect(said(await store.page('a', () => Promise.resolve(null)))).toBe('second'));
    time = 16;
    expect(said(await store.page('a', () => Promise.resolve(pageOf('third'))))).toBe('third');
  });

  it('counts the age from the start of the making', async () => {
    const store = new PageStore(limits, () => time);
    await store.page('a', () => {
      time = 3;
      return Promise.resolve(pageOf('slow'));
    });
    time = 10;
    expect(said(await store.page('a', () => Promise.resolve(pageOf('new'))))).toBe('new');
  });

  it('keeps the old page when the new one fails, until it is too old', async () => {
    const store = new PageStore(limits, () => time);
    await store.page('a', () => Promise.resolve(pageOf('good')));
    time = 7;
    await store.page('a', () => Promise.reject(new Error('TEST ONLY')));
    await store.page('a', () => Promise.resolve(pageOf('broken', false)));
    await new Promise((done) => setTimeout(done));
    expect(said(await store.page('a', () => Promise.resolve(pageOf('broken', false))))).toBe('good');
    time = 10;
    await expect(store.page('a', () => Promise.reject(new Error('TEST ONLY')))).rejects.toThrow('TEST ONLY');
  });

  it('makes one page for all who ask together', async () => {
    const store = new PageStore(limits, () => time);
    const make = vi.fn(() => new Promise<MadePage>((done) => setTimeout(done, 5, pageOf('one'))));
    const all = await Promise.all(Array.from({ length: 100 }, () => store.page('a', make)));
    expect(all.map(said)).toEqual(Array.from({ length: 100 }, () => 'one'));
    expect(make).toHaveBeenCalledTimes(1);
  });

  it('does not keep a page that is not whole, nor hand it to the others who waited', async () => {
    const store = new PageStore(limits, () => time);
    const first = store.page('a', () => new Promise((done) => setTimeout(done, 5, pageOf('refused', false))));
    const second = store.page('a', () => Promise.resolve(pageOf('whole')));
    expect(said(await first)).toBe('refused');
    expect(said(await second)).toBe('whole');
    expect(said(await store.page('a', () => Promise.resolve(null)))).toBe('whole');
    expect(await store.page('b', () => Promise.resolve(null))).toBeNull();
  });

  it('lets the page not asked for the longest go when there is no room', async () => {
    const store = new PageStore({ ...limits, room: 2 * 2048 + 10 }, () => time);
    await store.page('a', () => Promise.resolve(pageOf('a')));
    await store.page('b', () => Promise.resolve(pageOf('b')));
    await store.page('a', () => Promise.resolve(pageOf('again')));
    await store.page('c', () => Promise.resolve(pageOf('c')));
    expect(said(await store.page('a', () => Promise.resolve(pageOf('again'))))).toBe('a');
    expect(said(await store.page('b', () => Promise.resolve(pageOf('again'))))).toBe('again');
  });

  it('presses a page and gives it back as it was', async () => {
    const page = await madePage(new Response('بِسْمِ ٱللَّهِ '.repeat(500), { headers: { 'content-type': 'text/html' } }), true);
    expect(page.body.length).toBeLessThan(500);
    expect(new TextDecoder().decode(await opened(page))).toBe('بِسْمِ ٱللَّهِ '.repeat(500));
    expect(page.headers).toContainEqual(['content-type', 'text/html']);
  });

  it('takes a page of Angular as whole only when it is found and nothing failed', async () => {
    expect((await madePage(new Response('x'), true)).whole).toBe(true);
    expect((await madePage(new Response('x'), false)).whole).toBe(false);
    expect((await madePage(new Response('x', { status: 404 }), true)).whole).toBe(false);
  });
});
