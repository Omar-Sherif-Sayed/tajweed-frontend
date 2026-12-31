import { PLATFORM_ID, REQUEST_CONTEXT, TransferState } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { notifyManager, QueryClient, QueryObserver } from '@tanstack/angular-query-experimental';
import { PageReport } from './page-report';
import { ANSWERS, holdPageWhileAsking, QUERY_CLIENT } from './query-client';

describe('the store of answers', () => {
  it('holds the page until the last answer was handed to its reader', async () => {
    const steps: string[] = [];
    const client = new QueryClient();
    holdPageWhileAsking(client, {
      add: () => {
        steps.push('held');
        return () => steps.push('let go');
      },
    } as never);
    // The way `injectQuery` reads: each change is handed over a moment after it happened.
    const read = (key: string, ms: number): (() => void) =>
      new QueryObserver(client, { queryKey: [key], queryFn: () => new Promise((done) => setTimeout(done, ms, key)) }).subscribe(
        notifyManager.batchCalls((state) => {
          if (state.isSuccess) {
            steps.push(`${key} handed over`);
          }
        }),
      );
    const stop = [read('first', 5), read('last', 30)];
    await vi.waitFor(() => expect(steps).toContain('let go'));
    expect(steps).toEqual(['held', 'first handed over', 'last handed over', 'let go']);
    stop.forEach((end) => end());
  });

  it('carries the answers from the server to the browser, and not a failure', async () => {
    TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
    const server = TestBed.inject(QUERY_CLIENT);
    await server.fetchQuery({ queryKey: ['answer'], queryFn: () => Promise.resolve('TEST ONLY') });
    await server.prefetchQuery({ queryKey: ['failure'], queryFn: () => Promise.reject(new Error('TEST ONLY')) });
    const sent = JSON.parse(TestBed.inject(TransferState).toJson());

    TestBed.resetTestingModule();
    const page = TestBed.inject(TransferState);
    page.set(ANSWERS, sent[ANSWERS]);
    const browser = TestBed.inject(QUERY_CLIENT);
    expect(browser.getQueryData(['answer'])).toBe('TEST ONLY');
    expect(browser.getQueryState(['failure'])).toBeUndefined();
    expect(page.hasKey(ANSWERS)).toBe(false);
  });

  it('tells the server when an answer did not come, and only then', async () => {
    const report: PageReport = {};
    TestBed.configureTestingModule({
      providers: [
        { provide: PLATFORM_ID, useValue: 'server' },
        { provide: REQUEST_CONTEXT, useValue: report },
      ],
    });
    const server = TestBed.inject(QUERY_CLIENT);
    await server.prefetchQuery({ queryKey: ['answer'], queryFn: () => Promise.resolve('TEST ONLY') });
    expect(report.incomplete).toBeUndefined();
    await server.prefetchQuery({ queryKey: ['failure'], queryFn: () => Promise.reject(new Error('TEST ONLY')) });
    expect(report.incomplete).toBe(true);
  });

  it('takes the answers of a page the server had ready as new, so that nothing is asked again', () => {
    const page = TestBed.inject(TransferState);
    const old = Date.now() - 9 * 60_000;
    page.set(ANSWERS, { mutations: [], queries: [{ queryKey: ['a'], queryHash: '["a"]', state: { data: 'TEST ONLY', dataUpdatedAt: old, status: 'success' } }] } as never);
    const state = TestBed.inject(QUERY_CLIENT).getQueryState(['a'])!;
    expect(state.data).toBe('TEST ONLY');
    expect(Date.now() - state.dataUpdatedAt).toBeLessThan(5_000);
  });
});
