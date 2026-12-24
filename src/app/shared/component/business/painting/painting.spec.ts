import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { SettingsService } from '@shared/service/settings.service';
import { PaintingComponent } from './painting';

describe('PaintingComponent', () => {
  it('keeps the plain phone preview on the smallest asset even on high-density screens', () => {
    const preferences = signal({ direction: 'zar', night: true });
    TestBed.configureTestingModule({ providers: [{ provide: SettingsService, useValue: { preferences } }] });
    const fixture = TestBed.createComponent(PaintingComponent);
    fixture.componentRef.setInput('sizes', '200px');
    fixture.componentRef.setInput('plain', true);
    fixture.detectChanges();
    const source = fixture.nativeElement.querySelector('source');
    expect(source.getAttribute('media')).toBe('(max-width: 720px)');
    expect(source.getAttribute('srcset')).toBe('/paintings/zar-night-384.webp 384w');
    expect(fixture.nativeElement.querySelector('img.plain').getAttribute('loading')).toBe('lazy');
  });

  it('reserves a 3:1 slot, serves one theme and gives priority only when requested', () => {
    const preferences = signal({ direction: 'sinwan', night: false });
    TestBed.configureTestingModule({ providers: [{ provide: SettingsService, useValue: { preferences } }] });
    const fixture = TestBed.createComponent(PaintingComponent);
    fixture.componentRef.setInput('sizes', '50vw');
    fixture.detectChanges();
    const image: HTMLImageElement = fixture.nativeElement.querySelector('img');
    expect(image.getAttribute('alt')).toBe('');
    expect(image.width).toBe(image.height * 3);
    expect(image.sizes).toBe('50vw');
    expect(image.getAttribute('loading')).toBe('lazy');
    expect(image.srcset).toContain('/paintings/sinwan-day-384.webp 384w');
    preferences.set({ direction: 'mountains', night: true });
    fixture.componentRef.setInput('priority', true);
    fixture.detectChanges();
    expect(image.getAttribute('fetchpriority')).toBe('high');
    expect(image.getAttribute('loading')).toBe('eager');
    expect(image.srcset.split(', ')).toEqual([384, 768, 1536].map((n) => '/paintings/mountains-night-' + n + '.webp ' + n + 'w'));
  });
});
