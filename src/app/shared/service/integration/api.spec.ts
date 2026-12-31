import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { REQUEST_CONTEXT } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { PageReport } from '@shared/service/page-report';
import { ApiClient } from './api';

describe('ApiClient', () => {
  let report: PageReport;

  /** Asks once and answers with a `Cache-Control`. */
  async function answered(cacheControl: string): Promise<unknown> {
    const answer = TestBed.inject(ApiClient).get('/v1/dictionaries');
    TestBed.inject(HttpTestingController)
      .expectOne((r) => r.url.endsWith('/v1/dictionaries'))
      .flush({ data: 'TEST ONLY' }, { headers: { 'Cache-Control': cacheControl } });
    return answer;
  }

  beforeEach(() => {
    report = {};
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideTranslateService(), { provide: REQUEST_CONTEXT, useFactory: () => report }],
    });
  });

  it('gives the data of the answer', async () => {
    expect(await answered('max-age=3600')).toBe('TEST ONLY');
    expect(report.incomplete).toBeUndefined();
  });

  it('tells the server not to keep a page whose answer is not to be kept: the books are still loading', async () => {
    expect(await answered('no-store')).toBe('TEST ONLY');
    expect(report.incomplete).toBe(true);
  });
});
