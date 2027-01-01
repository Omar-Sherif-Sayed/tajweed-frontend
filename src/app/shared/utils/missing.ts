import { HttpErrorResponse } from '@angular/common/http';

/**
 * Whether the backend answered that what was asked for does not exist, or that its address is not one: asking again gives the same.
 * Any other failure (no answer, an error of the server) may pass.
 *
 * @param error why a request failed
 * @returns whether there is nothing there
 */
export function isMissing(error: unknown): boolean {
  return error instanceof HttpErrorResponse && [400, 404].includes(error.status);
}
