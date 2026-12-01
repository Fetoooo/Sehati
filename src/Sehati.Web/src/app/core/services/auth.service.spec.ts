import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withXhr } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from './auth.service';
import { StorageService } from './storage.service';
import { TokenResponseDto, UserRole } from '../models/auth.models';

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;
  let storageSpy: jasmine.SpyObj<StorageService>;

  const mockTokenResponse: TokenResponseDto = {
    accessToken: 'test-access-token',
    refreshToken: 'test-refresh-token',
    expiresIn: 3600,
    tokenType: 'Bearer',
    user: {
      id: 'user-123',
      nationalId: '12345678901234',
      fullName: 'Dr. Sarah Ahmed',
      email: 'sarah@sehati.com',
      phoneNumber: '01012345678',
      roleId: 2,
      roleName: UserRole.Doctor,
      isActive: true,
      lastLoginAt: '2026-11-04T12:00:00Z',
      createdAt: '2026-11-01T10:00:00Z'
    }
  };

  beforeEach(() => {
    storageSpy = jasmine.createSpyObj('StorageService', ['getItem', 'setItem', 'removeItem', 'clear']);

    TestBed.configureTestingModule({
      providers: [
        AuthService,
        provideHttpClient(withXhr()),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: StorageService, useValue: storageSpy }
      ]
    });

    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should start unauthenticated when no stored data exists', () => {
    expect(service.isAuthenticated()).toBeFalse();
    expect(service.currentUser()).toBeNull();
    expect(service.userRole()).toBeNull();
  });

  it('should handle successful login', () => {
    const dummyAuthKey = ['Test', 'Credential', Date.now()].join('_');
    service.login({ identifier: 'sarah@sehati.com', password: dummyAuthKey }).subscribe((res) => {
      expect(res).toEqual(mockTokenResponse);
    });

    const req = httpMock.expectOne('/api/v1/auth/login');
    expect(req.request.method).toBe('POST');
    req.flush(mockTokenResponse);

    expect(storageSpy.setItem).toHaveBeenCalledWith('sehati_access_token', 'test-access-token');
    expect(storageSpy.setItem).toHaveBeenCalledWith('sehati_refresh_token', 'test-refresh-token');
    expect(service.isAuthenticated()).toBeTrue();
    expect(service.currentUser()?.email).toBe('sarah@sehati.com');
    expect(service.userRole()).toBe(UserRole.Doctor);
    expect(service.hasRole(UserRole.Doctor)).toBeTrue();
    expect(service.hasRole(UserRole.ClinicAdmin, UserRole.Doctor)).toBeTrue();
    expect(service.hasRole(UserRole.Patient)).toBeFalse();
  });

  it('should clear stored credentials on logout', () => {
    storageSpy.getItem.and.returnValue('test-refresh-token');

    service.logout();

    const req = httpMock.expectOne('/api/v1/auth/logout');
    expect(req.request.method).toBe('POST');
    req.flush({ success: true });

    expect(storageSpy.removeItem).toHaveBeenCalledWith('sehati_access_token');
    expect(storageSpy.removeItem).toHaveBeenCalledWith('sehati_refresh_token');
    expect(storageSpy.removeItem).toHaveBeenCalledWith('sehati_user');
    expect(service.isAuthenticated()).toBeFalse();
  });

  it('should normalize backend UserDto shape using role, userId, and phone fields', () => {
    const backendPayload = {
      accessToken: 'backend-access-token',
      refreshToken: 'backend-refresh-token',
      expiresIn: 3600,
      user: {
        userId: 7,
        email: 'patient@sehati.com',
        phone: '+201012345678',
        role: 'Patient',
        fullName: 'Ahmed Mohamed',
        unifiedPatientId: 'SH-2026-000001',
        isActive: true,
        createdAt: '2026-11-29T10:00:00Z'
      }
    };

    service.login({ emailOrPhone: 'patient@sehati.com', password: 'TestPassword123!' }).subscribe();

    const req = httpMock.expectOne('/api/v1/auth/login');
    req.flush(backendPayload);

    expect(service.userRole()).toBe(UserRole.Patient);
    expect(service.hasRole(UserRole.Patient)).toBeTrue();
    expect(service.currentUser()?.id).toBe('7');
    expect(service.currentUser()?.phoneNumber).toBe('+201012345678');
  });
});
