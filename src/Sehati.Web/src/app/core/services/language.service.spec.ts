import { TestBed } from '@angular/core/testing';
import { LanguageService } from './language.service';
import { StorageService } from './storage.service';

describe('LanguageService', () => {
  let service: LanguageService;
  let storageSpy: jasmine.SpyObj<StorageService>;

  beforeEach(() => {
    storageSpy = jasmine.createSpyObj('StorageService', ['getItem', 'setItem']);
    storageSpy.getItem.and.returnValue(null);

    TestBed.configureTestingModule({
      providers: [
        LanguageService,
        { provide: StorageService, useValue: storageSpy }
      ]
    });

    service = TestBed.inject(LanguageService);
  });

  it('should be created with default ar language', () => {
    expect(service).toBeTruthy();
    expect(service.currentLang()).toBe('ar');
    expect(service.isRtl()).toBeTrue();
  });

  it('should toggle language between ar and en', () => {
    service.toggleLanguage();
    expect(service.currentLang()).toBe('en');
    expect(service.isRtl()).toBeFalse();
    expect(storageSpy.setItem).toHaveBeenCalledWith('sehati_lang', 'en');

    service.toggleLanguage();
    expect(service.currentLang()).toBe('ar');
    expect(service.isRtl()).toBeTrue();
    expect(storageSpy.setItem).toHaveBeenCalledWith('sehati_lang', 'ar');
  });

  it('should translate known keys correctly', () => {
    expect(service.t('brandTitle')).toBe('صِحّتي');
    service.setLanguage('en');
    expect(service.t('brandTitle')).toBe('SEHATI');
  });

  it('should return the key itself if not found in dictionary', () => {
    expect(service.t('non_existing_key_xyz')).toBe('non_existing_key_xyz');
  });
});
