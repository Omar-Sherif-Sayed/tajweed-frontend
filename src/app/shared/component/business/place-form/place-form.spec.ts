import { TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { PrayerSettings } from '@shared/service/prayer/prayer-settings.service';
import { PlaceFormComponent } from './place-form';

describe('PlaceFormComponent', () => {
  it('says the location is missing only after it was asked for and did not come', async () => {
    TestBed.configureTestingModule({ imports: [PlaceFormComponent], providers: [provideTranslateService()] });
    const fixture = TestBed.createComponent(PlaceFormComponent);
    const settings = TestBed.inject(PrayerSettings);
    settings.place.set(null);
    await fixture.whenStable();
    const said = (): string | undefined => fixture.nativeElement.querySelector('[role="status"]')?.textContent;
    expect(said()).toBeUndefined();
    settings.problem.set('denied');
    await fixture.whenStable();
    expect(said()).toBe('prayer.noLocation');
  });
});
