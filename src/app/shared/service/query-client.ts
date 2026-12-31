import { isPlatformServer } from '@angular/common';
import { inject, InjectionToken, makeStateKey, PendingTasks, PLATFORM_ID, REQUEST_CONTEXT, TransferState } from '@angular/core';
import { dehydrate, DehydratedState, hydrate, notifyManager, QueryClient } from '@tanstack/angular-query-experimental';

import { PageReport } from './page-report';

/** Where the answers travel in the page, from the server to the browser. */
export const ANSWERS = makeStateKey<DehydratedState>('tajweed-answers');

/**
 * Keeps the server from sending the page before every answer is drawn in it. Angular waits for the request itself, but
 * TanStack Query hands the answer to the page a moment later, and the page left without the last one: «loading» in place
 * of the content. The page is held from the start of a request until its answer has been handed over; from there on
 * Angular waits for its own drawing, and for any request that the drawing starts.
 *
 * @param client the store of answers
 * @param tasks Angular's list of what the page waits for
 */
export function holdPageWhileAsking(client: QueryClient, tasks: PendingTasks): void {
  let release: (() => void) | null = null;
  client.getQueryCache().subscribe((event) => {
    // «updated» comes after every reader of the query was told, so the release below is queued behind them all.
    if (event.type !== 'updated') {
      return;
    }
    if (client.isFetching() > 0) {
      release ??= tasks.add();
    } else if (release) {
      notifyManager.schedule(release);
      release = null;
    }
  });
}

/**
 * Tells the server when an answer did not come, so that a page with a piece missing is not kept for other visitors.
 *
 * @param client the store of answers
 * @param report what the server is told
 */
export function reportFailures(client: QueryClient, report: PageReport): void {
  client.getQueryCache().subscribe((event) => {
    if (event.type === 'updated' && event.action.type === 'error') {
      report.incomplete = true;
    }
  });
}

/**
 * The answers of a page, as new as the page's arrival. The server may have kept the page for some minutes; by their own
 * time the browser would ask the backend for all of them again, at once, for every visitor.
 *
 * @param state the answers in the page
 * @returns the same answers, taken now
 */
function arrivedNow(state: DehydratedState): DehydratedState {
  const now = Date.now();
  return { ...state, queries: state.queries.map((q) => ({ ...q, state: { ...q.state, dataUpdatedAt: now } })) };
}

/**
 * TanStack Query's store of answers, a new one for each running application. On the server every page is an application of
 * its own: one store for all of them would keep every answer until the server restarts, and its memory would only grow.
 *
 * The server's answers travel in the page and are in the browser's store before anything is drawn, so the browser takes
 * the page over as it is, asks for nothing again and never shows «loading» over content that is already there. An answer
 * that failed does not travel: the browser asks for it itself. The server asks once only, so that a visitor is not kept
 * waiting; the browser tries again twice.
 */
export const QUERY_CLIENT = new InjectionToken<QueryClient>('QUERY_CLIENT', {
  factory: () => {
    const server = isPlatformServer(inject(PLATFORM_ID));
    const page = inject(TransferState);
    const client = new QueryClient({ defaultOptions: { queries: { staleTime: 60_000, retry: server ? 0 : 2 } } });
    if (server) {
      holdPageWhileAsking(client, inject(PendingTasks));
      reportFailures(client, (inject(REQUEST_CONTEXT, { optional: true }) ?? {}) as PageReport);
      page.onSerialize(ANSWERS, () => dehydrate(client));
    } else {
      hydrate(client, arrivedNow(page.get(ANSWERS, { mutations: [], queries: [] })));
      page.remove(ANSWERS);
    }
    return client;
  },
});
