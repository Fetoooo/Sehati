import { Component, OnInit, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ClinicalService } from '../../../core/services/clinical.service';
import { AuthService } from '../../../core/services/auth.service';
import { LanguageService } from '../../../core/services/language.service';
import { ClinicService } from '../../../core/services/clinic.service';
import { AccessPermissionDto, ConsentScope } from '../../../core/models/clinical.models';
import { DoctorDto, ClinicDto } from '../../../core/models/clinic.models';

@Component({
  selector: 'app-consent',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="consent-page" [class.rtl]="langService.isRtl()">
      <!-- Page Header -->
      <header class="page-header">
        <div class="header-titles">
          <h1 class="page-title">{{ langService.isRtl() ? 'محرك الأذونات والخصوصية' : 'Dynamic Consent & Access Governance' }}</h1>
          <p class="page-subtitle">
            {{ langService.isRtl()
            ? 'تحكم كامل في الأطباء والمراكز الطبية المصرح لهم بالاطلاع على سجلك الطبي أو إضافة كشوفات جديدة.'
            : 'Granular patient-controlled consent. Manage who can view or append to your lifelong medical record.' }}
          </p>
        </div>
        <button class="medic-btn btn-primary" (click)="openGrantModal()">
          <span class="material-symbols-outlined">add_moderator</span>
          <span>{{ langService.isRtl() ? 'منح إذن جديد' : 'Grant New Permission' }}</span>
        </button>
      </header>

      @if (errorMessage()) {
        <div class="medic-alert alert-error" role="alert">{{ errorMessage() }}</div>
      }
      @if (successMessage()) {
        <div class="medic-alert alert-success" role="status">{{ successMessage() }}</div>
      }

      <!-- Permissions List Grid -->
      <div class="permissions-grid">
        @for (perm of permissions(); track perm) {
          <div class="medic-card permission-card" [class.revoked]="perm.isRevoked || !perm.isActive">
            <div class="card-head">
              <div class="provider-info">
                <span class="material-symbols-outlined provider-icon">
                  {{ perm.doctorId ? 'stethoscope' : 'local_hospital' }}
                </span>
                <div>
                  <h3 class="provider-name">{{ perm.doctorName || perm.clinicName || 'Healthcare Provider' }}</h3>
                  <span class="provider-sub">{{ perm.clinicName ? perm.clinicName : (langService.isRtl() ? 'طبيب معالج' : 'Licensed Physician') }}</span>
                </div>
              </div>
              <span class="medic-badge" [class.badge-success]="perm.isActive && !perm.isRevoked" [class.badge-danger]="perm.isRevoked || !perm.isActive">
                {{ perm.isActive && !perm.isRevoked ? (langService.isRtl() ? 'ساري ومفعل' : 'Active') : (langService.isRtl() ? 'ملغي / منتهي' : 'Revoked') }}
              </span>
            </div>
            <div class="card-body">
              <div class="permission-scope-badge">
                <span class="material-symbols-outlined">shield</span>
                <span>
                  {{ perm.scope === 'ViewAndAddRecords'
                  ? (langService.isRtl() ? 'صلاحية العرض والإضافة (View & Add)' : 'View & Add Records')
                  : (langService.isRtl() ? 'صلاحية العرض فقط (View Only)' : 'View Only') }}
                </span>
              </div>
              <div class="dates-meta">
                <span><strong>{{ langService.isRtl() ? 'تاريخ المنح:' : 'Granted:' }}</strong> {{ perm.grantedAt | date:'mediumDate' }}</span>
                @if (perm.expiresAt) {
                  <span><strong>{{ langService.isRtl() ? 'ينتهي في:' : 'Expires:' }}</strong> {{ perm.expiresAt | date:'mediumDate' }}</span>
                }
                @if (!perm.expiresAt) {
                  <span><strong>{{ langService.isRtl() ? 'المدة:' : 'Duration:' }}</strong> {{ langService.isRtl() ? 'دائم حتى الإلغاء' : 'Indefinite' }}</span>
                }
              </div>
            </div>
            @if (perm.isActive && !perm.isRevoked) {
              <div class="card-actions">
                <button class="medic-btn btn-danger btn-sm" (click)="revokePermission(perm.id)">
                  <span class="material-symbols-outlined">block</span>
                  <span>{{ langService.isRtl() ? 'إلغاء الصلاحية فوراً' : 'Revoke Access' }}</span>
                </button>
              </div>
            }
          </div>
        }
      </div>

      <!-- Grant Permission Modal Drawer -->
      @if (showGrantModal) {
        <div class="modal-backdrop">
          <div class="medic-card modal-dialog">
            <div class="modal-header">
              <h3>{{ langService.isRtl() ? 'منح صلاحية وصول جديدة' : 'Authorize Healthcare Provider' }}</h3>
              <button class="close-btn" (click)="closeGrantModal()">&times;</button>
            </div>
            <form [formGroup]="grantForm" (ngSubmit)="onGrantSubmit()">
              <div class="medic-form-group">
                <label class="medic-label">{{ langService.isRtl() ? 'الطبيب أو العيادة' : 'Doctor or Clinic' }} <span class="req">*</span></label>
                <select class="medic-select" formControlName="provider">
                  <option value="">{{ langService.isRtl() ? 'اختر مقدم الرعاية' : 'Select a provider' }}</option>
                  @for (doctor of doctors(); track doctor.id) {
                    <option [value]="'doctor:' + doctor.id">{{ doctor.fullName }} — {{ doctor.specialty }}</option>
                  }
                  @for (clinic of clinics(); track clinic.id) {
                    <option [value]="'clinic:' + clinic.id">{{ clinic.name }}</option>
                  }
                </select>
              </div>
              <div class="medic-form-group">
                <label class="medic-label">{{ langService.isRtl() ? 'مستوى الصلاحية' : 'Permission Scope' }} <span class="req">*</span></label>
                <select class="medic-select" formControlName="scope">
                  <option value="ViewOnly">{{ langService.isRtl() ? 'الاطلاع فقط على السجل الطبي (View Only)' : 'View Only (Read clinical chart)' }}</option>
                  <option value="ViewAndAddRecords">{{ langService.isRtl() ? 'الاطلاع وإضافة كشوفات وروشتات (View & Add)' : 'View & Add Records (Consultation & Prescriptions)' }}</option>
                </select>
              </div>
              <div class="medic-form-group">
                <label class="medic-label">{{ langService.isRtl() ? 'مدة الصلاحية' : 'Access Expiration' }} <span class="req">*</span></label>
                <select class="medic-select" formControlName="expiryDays">
                  <option [ngValue]="1">{{ langService.isRtl() ? '24 ساعة (كشف عاجل)' : '24 Hours (Urgent Visit)' }}</option>
                  <option [ngValue]="7">{{ langService.isRtl() ? 'أسبوع واحد (متابعة واستشارة)' : '1 Week (Standard Review)' }}</option>
                  <option [ngValue]="30">{{ langService.isRtl() ? 'شهر واحد' : '30 Days' }}</option>
                  <option [ngValue]="null">{{ langService.isRtl() ? 'دائم حتى الإلغاء اليدوي' : 'Indefinite (Until manually revoked)' }}</option>
                </select>
              </div>
              <div class="modal-actions">
                <button type="button" class="medic-btn btn-outline" (click)="closeGrantModal()">
                  {{ langService.isRtl() ? 'إلغاء' : 'Cancel' }}
                </button>
                <button type="submit" class="medic-btn btn-primary" [disabled]="grantForm.invalid || saving() || doctors().length + clinics().length === 0">
                  {{ saving() ? (langService.isRtl() ? 'جارٍ الحفظ…' : 'Saving…') : (langService.isRtl() ? 'تأكيد ومنح الصلاحية' : 'Authorize Access') }}
                </button>
              </div>
            </form>
          </div>
        </div>
      }
    </div>
    `,
  changeDetection: ChangeDetectionStrategy.Eager,
  styles: [`
    .consent-page {
      display: flex;
      flex-direction: column;
      gap: 1.75rem;

      &.rtl {
        direction: rtl;
        text-align: right;
      }
    }

    .page-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      flex-wrap: wrap;
    }

    .page-title {
      font-size: 1.75rem;
      font-weight: 800;
      color: var(--color-text-brand);
      letter-spacing: -0.02em;
    }

    .page-subtitle {
      font-size: 0.925rem;
      color: var(--color-text-muted);
      margin-top: 0.25rem;
      max-width: 700px;
    }

    .permissions-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr));
      gap: 1.5rem;
    }

    .permission-card {
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 1.25rem;
      border: 1.5px solid var(--color-border-subtle);

      &.revoked {
        opacity: 0.7;
        background: var(--color-surface-tint);
      }
    }

    .card-head {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 0.75rem;
    }

    .provider-info {
      display: flex;
      align-items: center;
      gap: 0.75rem;

      .provider-icon {
        width: 40px;
        height: 40px;
        border-radius: var(--radius-md);
        background: var(--color-primary-surface);
        color: var(--color-primary-base);
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 1.4rem;
      }

      .provider-name {
        font-size: 1.05rem;
        font-weight: 700;
        color: var(--color-text-main);
      }

      .provider-sub {
        font-size: 0.785rem;
        color: var(--color-text-muted);
      }
    }

    .card-body {
      display: flex;
      flex-direction: column;
      gap: 0.85rem;
    }

    .permission-scope-badge {
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      padding: 0.4rem 0.85rem;
      border-radius: var(--radius-sm);
      background: var(--color-surface-tint);
      color: var(--color-primary-dark);
      font-size: 0.825rem;
      font-weight: 700;
      border: 1px solid rgba(8, 131, 149, 0.2);

      .material-symbols-outlined {
        font-size: 1.1rem;
        color: var(--color-primary-base);
      }
    }

    .dark-theme .permission-scope-badge {
      color: var(--color-primary-accent);
    }

    .dates-meta {
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
      font-size: 0.825rem;
      color: var(--color-text-muted);
    }

    .card-actions {
      display: flex;
      justify-content: flex-end;
      padding-top: 0.75rem;
      border-top: 1px solid var(--color-border-subtle);

      .btn-sm {
        padding: 0.45rem 0.85rem;
        font-size: 0.85rem;
      }
    }

    /* Modal */
    .modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(10, 77, 104, 0.45);
      backdrop-filter: blur(4px);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
      padding: 1rem;
    }

    .modal-dialog {
      width: 100%;
      max-width: 500px;
      padding: 2.25rem 2rem;
    }

    .modal-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 1.5rem;

      .close-btn {
        background: none;
        border: none;
        font-size: 1.5rem;
        cursor: pointer;
        color: var(--color-text-muted);
      }
    }

    .modal-actions {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 0.75rem;
      margin-top: 1.5rem;
    }
  `]
})
export class ConsentComponent implements OnInit {
  private clinicalService = inject(ClinicalService);
  private clinicService = inject(ClinicService);
  private authService = inject(AuthService);
  public langService = inject(LanguageService);
  private fb = inject(FormBuilder);

  public user = this.authService.currentUser;
  public permissions = signal<AccessPermissionDto[]>([]);
  public doctors = signal<DoctorDto[]>([]);
  public clinics = signal<ClinicDto[]>([]);
  public showGrantModal = false;
  public saving = signal(false);
  public errorMessage = signal('');
  public successMessage = signal('');

  public grantForm = this.fb.group({
    provider: ['', Validators.required],
    scope: ['ViewAndAddRecords' as ConsentScope, Validators.required],
    expiryDays: [7]
  });

  ngOnInit(): void {
    this.loadPermissions();
  }

  loadPermissions(): void {
    const patientId = this.user()?.patientId;
    if (!patientId) {
      this.errorMessage.set(this.langService.isRtl() ? 'تعذر تحديد ملف المريض. سجل الدخول مرة أخرى.' : 'Unable to identify the patient record. Please sign in again.');
      return;
    }
    this.clinicalService.getConsentPermissions(String(patientId)).subscribe({
      next: (res) => this.permissions.set(res),
      error: () => this.errorMessage.set(this.langService.isRtl() ? 'تعذر تحميل الأذونات من الخادم.' : 'Could not load permissions from the server.')
    });
  }

  openGrantModal(): void {
    this.errorMessage.set('');
    this.successMessage.set('');
    this.grantForm.reset({ provider: '', scope: 'ViewAndAddRecords', expiryDays: 7 });
    this.clinicService.getDoctors().subscribe({
      next: (doctors) => this.doctors.set(doctors),
      error: () => this.errorMessage.set(this.langService.isRtl() ? 'تعذر تحميل قائمة الأطباء.' : 'Could not load doctors.')
    });
    this.clinicService.getClinics(1, 100).subscribe({
      next: (response) => this.clinics.set(response.items.filter((clinic) => clinic.isActive)),
      error: () => this.errorMessage.set(this.langService.isRtl() ? 'تعذر تحميل قائمة العيادات.' : 'Could not load clinics.')
    });
    this.showGrantModal = true;
  }

  closeGrantModal(): void {
    this.showGrantModal = false;
  }

  onGrantSubmit(): void {
    if (this.grantForm.invalid) return;
    const patientId = this.user()?.patientId;
    if (!patientId) return;
    const val = this.grantForm.value;
    const [providerType, providerId] = (val.provider || '').split(':');
    const request = {
      doctorId: providerType === 'doctor' ? Number(providerId) : null,
      clinicId: providerType === 'clinic' ? Number(providerId) : null,
      accessType: val.scope === 'ViewAndAddRecords' ? 2 : 1,
      expiresAt: val.expiryDays ? new Date(Date.now() + Number(val.expiryDays) * 86400000).toISOString() : null
    };
    this.saving.set(true);
    this.errorMessage.set('');
    this.clinicalService.grantConsent(String(patientId), request).subscribe({
      next: (permission) => {
        this.permissions.update((list) => [permission, ...list.filter((item) => item.id !== permission.id)]);
        this.successMessage.set(this.langService.isRtl() ? 'تم حفظ الإذن بنجاح.' : 'Permission saved successfully.');
        this.saving.set(false);
        this.closeGrantModal();
      },
      error: () => {
        this.errorMessage.set(this.langService.isRtl() ? 'فشل حفظ الإذن. تحقق من البيانات وحاول مرة أخرى.' : 'Could not save permission. Check the selected provider and try again.');
        this.saving.set(false);
      }
    });
  }

  revokePermission(permissionId: string): void {
    const patientId = this.user()?.patientId;
    if (!patientId) return;
    this.saving.set(true);
    this.errorMessage.set('');
    this.clinicalService.revokeConsent(String(patientId), permissionId).subscribe({
      next: () => {
        this.permissions.update((list) => list.map((permission) => permission.id === permissionId
          ? { ...permission, isRevoked: true, isActive: false }
          : permission));
        this.successMessage.set(this.langService.isRtl() ? 'تم إلغاء الإذن.' : 'Permission revoked successfully.');
        this.saving.set(false);
      },
      error: () => {
        this.errorMessage.set(this.langService.isRtl() ? 'تعذر إلغاء الإذن. حاول مرة أخرى.' : 'Could not revoke permission. Please try again.');
        this.saving.set(false);
      }
    });
  }
}

