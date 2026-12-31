/**
 * What the application tells the server about the page it draws: Angular's `REQUEST_CONTEXT`, one object per page. The
 * server keeps a page ready for the next visitors (`src/server/page-store.ts`) only when nothing in it is missing.
 */
export interface PageReport {
  /** Whether an answer the page asked for did not come, or the backend said that it is not to be kept (its books are still loading). */
  incomplete?: boolean;
}
