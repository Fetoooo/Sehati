import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { RegisterComponent } from './register.component';
import { AuthService } from '../../../core/services/auth.service';
import { LanguageService } from '../../../core/services/language.service';
import { TokenResponseDto, UserRole } from '../../../core/models/auth.models';

describe('RegisterComponent', () => {
  let component: RegisterComponent;
  let fixture: ComponentFixture<RegisterComponent>;
  let authServiceSpy: jasmine.SpyObj<AuthService>;
  let langService: LanguageService;

  const mockTokenResponse: TokenResponseDto = {
    accessToken: 'test-jwt-token',
    refreshToken: 'test-refresh-token',
    expiresIn: 3600,
    tokenType: 'Bearer',
    user: {
      userId: 1,
      id: 'usr-1',
      nationalId: '29805121601234',
      fullName: 'Abadeer Ayman',
      email: 'abadeer@example.test',
      phoneNumber: '01093790392',
      roleId: 1,
      roleName: UserRole.Patient,
      isActive: true,
      createdAt: '2026-12-06T00:00:00Z'
    }
  };

  function populateValidForm(password = 'ValidPass1!'): void {
    component.registerForm.patchValue({
      fullName: 'Abadeer Ayman',
      nationalId: '29805121601234',
      email: 'abadeer@example.test',
      phoneNumber: '01093790392',
      dateOfBirth: '1995-01-01',
      gender: 'Male',
      bloodType: 'A+',
      password,
      confirmPassword: password,
      termsAccepted: true
    });
  }

  beforeEach(async () => {
    authServiceSpy = jasmine.createSpyObj('AuthService', ['register']);

    await TestBed.configureTestingModule({
      imports: [RegisterComponent, ReactiveFormsModule],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authServiceSpy }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(RegisterComponent);
    component = fixture.componentInstance;
    langService = TestBed.inject(LanguageService);
    langService.setLanguage('en');
    fixture.detectChanges();
  });

  it('should reject passwords missing uppercase, lowercase, digit, or special character', () => {
    const passCtrl = component.registerForm.get('password')!;

    passCtrl.setValue('lowercase1!');
    expect(passCtrl.hasError('passwordComplexity')).toBeTrue();
    expect(component.passwordStrength).toBeLessThan(4);

    passCtrl.setValue('UPPERCASE1!');
    expect(passCtrl.hasError('passwordComplexity')).toBeTrue();

    passCtrl.setValue('NoSpecial1');
    expect(passCtrl.hasError('passwordComplexity')).toBeTrue();
    expect(component.passwordStrength).toBeLessThan(4);

    passCtrl.setValue('NoDigits!!');
    expect(passCtrl.hasError('passwordComplexity')).toBeTrue();

    passCtrl.setValue('ValidPass1!');
    expect(passCtrl.valid).toBeTrue();
    expect(component.passwordStrength).toBe(4);
  });

  it('should reject today or future dates for dateOfBirth', () => {
    const dobCtrl = component.registerForm.get('dateOfBirth')!;
    const future = new Date(Date.now() + 86400000).toISOString().slice(0, 10);

    dobCtrl.setValue(future);
    expect(dobCtrl.hasError('futureDate')).toBeTrue();

    dobCtrl.setValue('1995-01-01');
    expect(dobCtrl.valid).toBeTrue();
  });

  it('should extract specific field errors on 400 validation failure', () => {
    populateValidForm('ValidPass1!');
    authServiceSpy.register.and.returnValue(throwError(() => ({
      status: 400,
      error: {
        message: 'One or more validation failures have occurred.',
        errors: {
          Password: ['Password must contain at least one special character.']
        }
      }
    })));

    component.onSubmit();

    expect(component.errorMessage).toContain('Password must contain at least one special character.');
    expect(component.errorMessage).not.toContain('One or more validation failures have occurred.');
  });

  it('should show specific phone conflict message in Arabic when API returns phone 409', () => {
    langService.setLanguage('ar');
    populateValidForm('ValidPass1!');
    authServiceSpy.register.and.returnValue(throwError(() => ({
      status: 409,
      error: {
        message: 'Phone number is already registered.'
      }
    })));

    component.onSubmit();

    expect(component.errorMessage).toContain('رقم الهاتف');
  });

  it('should submit valid registration payload without error', () => {
    populateValidForm('ValidPass1!');
    authServiceSpy.register.and.returnValue(of(mockTokenResponse));

    component.onSubmit();

    expect(authServiceSpy.register).toHaveBeenCalled();
    expect(component.isLoading).toBeFalse();
  });
});
