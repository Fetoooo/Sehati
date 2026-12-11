import { Component, OnInit, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import QRCode from 'qrcode';
import { PatientService } from '../../../core/services/patient.service';
import { AuthService } from '../../../core/services/auth.service';
import { LanguageService } from '../../../core/services/language.service';
import { ToastService } from '../../../core/services/toast.service';
import { EmergencyProfileDto, bloodTypeToEnum, formatBloodType } from '../../../core/models/patient.models';

@Component({
  selector: 'app-emergency-card',
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <div class="emergency-page" [class.rtl]="langService.isRtl()">
      <!-- Page Header -->
      @if (authService.isAuthenticated()) {
        <header class="page-header">
          <div class="header-titles">
            <h1 class="page-title">{{ langService.isRtl() ? 'بطاقة الطوارئ الرقمية (QR)' : 'Emergency Medical QR Profile' }}</h1>
            <p class="page-subtitle">
              {{ langService.isRtl()
              ? 'ملف الطوارئ الحيوي المتاح للإسعاف والمستشفيات عبر مسح رمز الاستجابة السريعة (QR) في الحالات الحرجة.'
              : 'Life-saving profile instantly accessible by first responders via QR scan without login credentials.' }}
            </p>
          </div>
          <div class="header-actions-group">
            @if (canEditEmergency()) {
              <button type="button" class="medic-btn btn-primary" (click)="openEditEmergencyModal()">
                <span class="material-symbols-outlined">edit</span>
                <span>{{ langService.isRtl() ? 'تعديل بيانات الطوارئ' : 'Edit Emergency Info' }}</span>
              </button>
            }
            <button type="button" class="medic-btn btn-secondary" (click)="printCard()">
              <span class="material-symbols-outlined">print</span>
              <span>{{ langService.isRtl() ? 'طباعة البطاقة' : 'Print Card' }}</span>
            </button>
          </div>
        </header>
      }

      <!-- Emergency Banner -->
      <div class="medic-alert alert-error emergency-alert">
        <span class="material-symbols-outlined">emergency</span>
        <div>
          <strong>{{ langService.isRtl() ? 'ملف طوارئ طبي مصرح به' : 'Official Emergency Medical Alert' }}</strong>
          <p>{{ langService.isRtl() ? 'هذه البيانات مخصصة لأطقم الإسعاف والطوارئ الطبية لتفادي التفاعلات الدوائية الخطرة.' : 'This critical profile prevents adverse drug interactions and facilitates immediate ER triage.' }}</p>
        </div>
      </div>

      <!-- Main Emergency Card -->
      <div class="medic-card emergency-card">
        <div class="card-top">
          <div class="brand-zone">
            <img src="/sehati_logo.png" alt="Sehati Logo" class="emergency-logo" />
            <div>
              <span class="em-title">{{ langService.isRtl() ? 'صِحّتي - بطاقة الطوارئ' : 'SEHATI EMERGENCY CARD' }}</span>
              @if (getHolderName()) {
                <span class="em-holder">{{ getHolderName() }}</span>
              }
              <span class="em-id" dir="ltr">{{ getUnifiedId() }}</span>
            </div>
          </div>

          <div class="blood-group-badge">
            <span class="bg-label">{{ langService.isRtl() ? 'فصيلة الدم' : 'BLOOD' }}</span>
            <span class="bg-value" dir="ltr">{{ getBloodTypeDisplay() }}</span>
          </div>
        </div>

        <div class="card-body-grid">
          <!-- Critical Allergies -->
          <div class="em-section">
            <h4 class="section-title danger-text">
              <span class="material-symbols-outlined">warning</span>
              <span>{{ langService.isRtl() ? 'حساسية دوائية وغذائية حرجة' : 'Critical Allergies' }}</span>
            </h4>
            <div class="tags-container">
              @if (getAllergies().length === 0) {
                <span class="empty-inline-note">{{ langService.isRtl() ? 'لا توجد حساسية مسجلة' : 'No known allergies recorded' }}</span>
              }
              @for (a of getAllergies(); track $index) {
                <span class="danger-pill">
                  <span class="material-symbols-outlined">coronavirus</span>
                  <span>{{ a }}</span>
                </span>
              }
            </div>
          </div>

          <!-- Chronic Conditions / Clinical Emergency Notes -->
          <div class="em-section">
            <h4 class="section-title">
              <span class="material-symbols-outlined">medical_information</span>
              <span>{{ langService.isRtl() ? 'ملاحظات وحالات مزمنة' : 'Emergency Notes & Conditions' }}</span>
            </h4>
            <div class="tags-container">
              @if (getConditionsOrNotes().length === 0) {
                <span class="empty-inline-note">{{ langService.isRtl() ? 'لا توجد ملاحظات طوارئ مسجلة' : 'No emergency notes recorded' }}</span>
              }
              @for (c of getConditionsOrNotes(); track $index) {
                <span class="info-pill">
                  <span class="material-symbols-outlined">vital_signs</span>
                  <span>{{ c }}</span>
                </span>
              }
            </div>
          </div>

          <!-- Active Medications -->
          <div class="em-section">
            <h4 class="section-title">
              <span class="material-symbols-outlined">medication</span>
              <span>{{ langService.isRtl() ? 'الأدوية الحالية المستمرة' : 'Ongoing Medications' }}</span>
            </h4>
            <div class="tags-container">
              @if ((profile()?.activeMedications?.length || 0) === 0) {
                <span class="empty-inline-note">{{ langService.isRtl() ? 'لا توجد أدوية مستمرة مسجلة' : 'No active medications recorded' }}</span>
              }
              @for (m of profile()?.activeMedications; track $index) {
                <span class="teal-pill">
                  <span class="material-symbols-outlined">pill</span>
                  <span>{{ m }}</span>
                </span>
              }
            </div>
          </div>

          <!-- Emergency Contact Person -->
          <div class="em-section emergency-contact-box">
            <h4 class="section-title">
              <span class="material-symbols-outlined">contact_phone</span>
              <span>{{ langService.isRtl() ? 'جهة الاتصال في الطوارئ' : 'Emergency Contact' }}</span>
            </h4>
            <div class="contact-details">
              <span class="contact-name">{{ profile()?.emergencyContactName || (langService.isRtl() ? 'غير محدد' : 'Not Specified') }}</span>
              @if (profile()?.emergencyContactPhone) {
                <a [href]="'tel:' + profile()!.emergencyContactPhone" class="contact-phone-btn" dir="ltr">
                  <span class="material-symbols-outlined">call</span>
                  <span>{{ profile()!.emergencyContactPhone }}</span>
                </a>
              }
            </div>
          </div>
        </div>

        <!-- Real Unique Scannable QR Code Visualization -->
        <div class="qr-code-footer">
          <div class="qr-box">
            @if (qrCodeDataUrl()) {
              <img [src]="qrCodeDataUrl()" [alt]="'QR ' + getUnifiedId()" class="qr-img" />
            } @else {
              <div class="qr-placeholder">
                <span class="material-symbols-outlined">qr_code_2</span>
              </div>
            }
          </div>
          <div class="qr-text">
            <span class="qr-headline">{{ langService.isRtl() ? 'رمز الطوارئ السريع الخاص بك' : 'Personal Instant Paramedic QR' }}</span>
            <span class="qr-sub" dir="ltr">{{ getQrTargetUrl() }}</span>
            <div class="qr-actions-row">
              <button type="button" class="qr-mini-btn" (click)="copyEmergencyLink()">
                <span class="material-symbols-outlined">{{ copiedLink() ? 'check' : 'content_copy' }}</span>
                <span>{{ copiedLink()
                  ? (langService.isRtl() ? 'تم النسخ' : 'Copied')
                  : (langService.isRtl() ? 'نسخ الرابط' : 'Copy Link') }}</span>
              </button>
              @if (qrCodeDataUrl()) {
                <a class="qr-mini-btn primary" [href]="qrCodeDataUrl()" [download]="'sehati-emergency-' + getUnifiedId() + '.png'">
                  <span class="material-symbols-outlined">download</span>
                  <span>{{ langService.isRtl() ? 'تحميل الرمز' : 'Save QR PNG' }}</span>
                </a>
              }
            </div>
          </div>
        </div>
      </div>

      <!-- Modal: Edit Emergency Profile -->
      @if (showEditModal()) {
        <div class="modal-backdrop">
          <div class="medic-card modal-dialog">
            <div class="modal-header">
              <h3>{{ langService.isRtl() ? 'تعديل بيانات الطوارئ والحالات المزمنة' : 'Edit Emergency Profile & Chronic Notes' }}</h3>
              <button type="button" class="close-btn" (click)="closeEditModal()">&times;</button>
            </div>
            <form [formGroup]="emergencyForm" (ngSubmit)="onSaveEmergencySubmit()">
              <div class="medic-form-group">
                <label class="medic-label">{{ langService.isRtl() ? 'فصيلة الدم' : 'Blood Type' }}</label>
                <select class="medic-select" formControlName="bloodType" dir="ltr">
                  <option value="0">{{ langService.isRtl() ? 'غير محدد (Unknown)' : 'Unknown' }}</option>
                  <option value="1">A+</option>
                  <option value="2">A-</option>
                  <option value="3">B+</option>
                  <option value="4">B-</option>
                  <option value="5">AB+</option>
                  <option value="6">AB-</option>
                  <option value="7">O+</option>
                  <option value="8">O-</option>
                </select>
              </div>
              <div class="medic-form-group">
                <label class="medic-label">{{ langService.isRtl() ? 'ملاحظات وحالات مزمنة' : 'Chronic Conditions & Emergency Notes' }}</label>
                <textarea
                  class="medic-textarea"
                  rows="3"
                  formControlName="emergencyNotes"
                  [placeholder]="langService.isRtl() ? 'مثال: السكري من النوع الثاني، ارتفاع ضغط الدم...' : 'e.g. Type 2 Diabetes, Hypertension...'"
                ></textarea>
              </div>
              <div class="medic-form-group">
                <label class="medic-label">{{ langService.isRtl() ? 'اسم جهة الاتصال في الطوارئ' : 'Emergency Contact Name' }}</label>
                <input class="medic-input" formControlName="emergencyContactName" [placeholder]="langService.isRtl() ? 'مثال: أحمد محمد (الأخ)' : 'e.g. Ahmed Mohamed'" />
              </div>
              <div class="medic-form-group">
                <label class="medic-label">{{ langService.isRtl() ? 'هاتف جهة الاتصال في الطوارئ' : 'Emergency Contact Phone' }}</label>
                <input class="medic-input" dir="ltr" formControlName="emergencyContactPhone" placeholder="01012345678" />
              </div>

              @if (saveError()) {
                <div class="modal-error-banner">
                  <span class="material-symbols-outlined">error_outline</span>
                  <span>{{ saveError() }}</span>
                </div>
              }
              <div class="modal-actions">
                <button type="button" class="medic-btn btn-outline" (click)="closeEditModal()" [disabled]="isSaving()">
                  {{ langService.isRtl() ? 'إلغاء' : 'Cancel' }}
                </button>
                <button type="submit" class="medic-btn btn-primary" [disabled]="emergencyForm.invalid || isSaving()">
                  <span>{{ isSaving() ? (langService.isRtl() ? 'جاري الحفظ...' : 'Saving...') : (langService.isRtl() ? 'حفظ' : 'Save') }}</span>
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
    .emergency-page {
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

    .emergency-alert {
      border-left: 5px solid #DC2626;

      &.rtl {
        border-left: none;
        border-right: 5px solid #DC2626;
      }
    }

    .header-actions-group {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 0.65rem;
    }

    .emergency-card {
      max-width: 1000px;
      margin: 0 auto;
      width: 100%;
      border: 2px solid rgba(220, 38, 38, 0.28);
      box-shadow: var(--shadow-card);
      display: flex;
      flex-direction: column;
      gap: 1.5rem;
    }

    .card-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 1rem;
      border-bottom: 2px solid var(--color-border-subtle);
      padding-bottom: 1.15rem;
    }

    .brand-zone {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      min-width: 0;
      gap: 0.85rem;

      .emergency-logo {
        width: 52px;
        height: 52px;
        border-radius: 12px;
        background: #FFFFFF;
        padding: 3px;
        border: 1px solid var(--color-border-subtle);
      }

      .em-title {
        display: block;
        font-size: 1.1rem;
        font-weight: 800;
        color: var(--color-primary-dark);
        letter-spacing: 0.03em;
      }

      .em-holder {
        display: block;
        font-size: 0.96rem;
        font-weight: 700;
        color: var(--color-text-main);
        margin-top: 0.1rem;
      }

      .em-id {
        display: inline-block;
        font-family: monospace;
        font-size: 0.95rem;
        font-weight: 800;
        color: var(--color-primary-base);
        margin-top: 0.1rem;
      }
    }

    .blood-group-badge {
      display: flex;
      flex-direction: column;
      align-items: center;
      background: #DC2626;
      color: #FFFFFF;
      padding: 0.45rem 1.3rem;
      border-radius: var(--radius-md);
      box-shadow: 0 4px 12px rgba(220, 38, 38, 0.35);

      .bg-label {
        font-size: 0.65rem;
        font-weight: 800;
        letter-spacing: 0.1em;
      }

      .bg-value {
        font-size: 1.45rem;
        font-weight: 900;
        line-height: 1.15;
      }
    }

    .card-body-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 1rem;
    }

    .em-section {
      display: flex;
      flex-direction: column;
      gap: 0.65rem;
      background: var(--color-surface-tint);
      border: 1px solid var(--color-border-subtle);
      border-radius: 14px;
      padding: 1rem 1.15rem;

      .section-title {
        display: flex;
        align-items: center;
        gap: 0.45rem;
        font-size: 0.95rem;
        font-weight: 800;
        color: var(--color-text-main);
        margin: 0;

        &.danger-text {
          color: #DC2626;
        }

        .material-symbols-outlined {
          font-size: 1.2rem;
        }
      }
    }

    .tags-container {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
    }

    .danger-pill,
    .info-pill,
    .teal-pill {
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
      padding: 0.35rem 0.75rem;
      border-radius: var(--radius-pill);
      font-size: 0.825rem;
      font-weight: 700;

      .material-symbols-outlined {
        font-size: 1rem;
      }
    }

    .danger-pill {
      background: #FEE2E2;
      color: #B91C1C;
      border: 1px solid rgba(220, 38, 38, 0.3);
    }

    .info-pill {
      background: #EFF6FF;
      color: #1D4ED8;
      border: 1px solid rgba(29, 78, 216, 0.3);
    }

    .teal-pill {
      background: var(--color-primary-surface);
      color: var(--color-primary-dark);
      border: 1px solid rgba(8, 131, 149, 0.3);
    }

    .dark-theme {
      .danger-pill {
        background: rgba(220, 38, 38, 0.2);
        color: #F87171;
      }

      .info-pill {
        background: rgba(29, 78, 216, 0.2);
        color: #60A5FA;
      }

      .teal-pill {
        background: var(--color-surface-tint);
        color: var(--color-primary-accent);
      }
    }

    .emergency-contact-box {
      .contact-details {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 0.75rem;
        margin-top: 0.2rem;

        .contact-name {
          font-size: 1rem;
          font-weight: 700;
          color: var(--color-text-main);
        }

        .contact-phone-btn {
          display: inline-flex;
          align-items: center;
          gap: 0.4rem;
          padding: 0.5rem 1rem;
          background: #059669;
          color: #FFFFFF;
          border-radius: var(--radius-pill);
          text-decoration: none;
          font-weight: 700;
          font-size: 0.9rem;
          box-shadow: 0 4px 10px rgba(5, 150, 105, 0.3);
        }
      }
    }

    .qr-code-footer {
      display: flex;
      align-items: center;
      gap: 1.5rem;
      border-top: 1.5px solid var(--color-border-subtle);
      padding-top: 1.25rem;

      .qr-box {
        width: 112px;
        height: 112px;
        flex-shrink: 0;
        background: #FFFFFF;
        padding: 6px;
        border-radius: 12px;
        box-shadow: var(--shadow-sm);
        border: 1px solid var(--color-border-subtle);
        display: flex;
        align-items: center;
        justify-content: center;

        .qr-img {
          width: 100%;
          height: 100%;
          display: block;
          border-radius: 6px;
        }

        .qr-placeholder {
          color: #0A4D68;
          .material-symbols-outlined { font-size: 2.5rem; }
        }
      }

      .qr-text {
        display: flex;
        flex-direction: column;
        gap: 0.35rem;
        min-width: 0;

        .qr-headline {
          font-size: 1.05rem;
          font-weight: 800;
          color: var(--color-text-brand);
        }

        .qr-sub {
          font-family: monospace;
          font-size: 0.82rem;
          color: var(--color-text-muted);
          word-break: break-all;
        }

        .qr-actions-row {
          display: flex;
          flex-wrap: wrap;
          gap: 0.5rem;
          margin-top: 0.25rem;
        }

        .qr-mini-btn {
          display: inline-flex;
          align-items: center;
          gap: 0.35rem;
          height: 32px;
          padding: 0 0.75rem;
          border-radius: 9999px;
          border: 1px solid var(--color-border-subtle);
          background: var(--color-surface-card);
          color: var(--color-text-main);
          font-size: 0.78rem;
          font-weight: 700;
          text-decoration: none;
          cursor: pointer;
          transition: all 0.15s ease;

          .material-symbols-outlined { font-size: 0.95rem; }

          &.primary {
            background: rgba(8, 131, 149, 0.1);
            border-color: rgba(8, 131, 149, 0.28);
            color: var(--color-primary-base);
          }

          &:hover {
            border-color: var(--color-primary-base);
            color: var(--color-primary-base);
          }
        }
      }
    }

    .empty-inline-note {
      font-size: 0.85rem;
      color: var(--color-text-muted);
      font-weight: 600;
    }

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
      padding: 1.75rem;
    }

    .modal-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 1.25rem;

      h3 { margin: 0; font-size: 1.1rem; font-weight: 800; color: var(--color-text-main); }

      .close-btn {
        background: none;
        border: none;
        font-size: 1.5rem;
        cursor: pointer;
        color: var(--color-text-muted);
      }
    }

    .medic-textarea {
      width: 100%;
      padding: 0.65rem 0.85rem;
      border-radius: var(--radius-sm);
      border: 1px solid var(--color-border-subtle);
      background: var(--color-surface-card);
      color: var(--color-text-main);
      font-family: inherit;
      font-size: 0.9rem;
      resize: vertical;
      box-sizing: border-box;
    }

    .modal-error-banner {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.65rem 0.85rem;
      border-radius: 10px;
      background: rgba(220, 38, 38, 0.09);
      border: 1px solid rgba(220, 38, 38, 0.25);
      color: #DC2626;
      font-size: 0.84rem;
      font-weight: 700;
      margin-top: 0.75rem;
    }

    .modal-actions {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 0.75rem;
      margin-top: 1.25rem;
    }

    @media (max-width: 640px) {
      .card-body-grid {
        grid-template-columns: 1fr;
      }

      .emergency-contact-box {
        .contact-details {
          flex-direction: column;
          align-items: flex-start;
        }
      }
    }

    @media (max-width: 480px) {
      .header-actions-group {
        width: 100%;
      }

      .header-actions-group .medic-btn {
        flex: 1 1 100%;
        justify-content: center;
      }

      .blood-group-badge {
        width: 100%;
      }
    }
  `]
})
export class EmergencyCardComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private patientService = inject(PatientService);
  private toastService = inject(ToastService);
  private fb = inject(FormBuilder);
  public authService = inject(AuthService);
  public langService = inject(LanguageService);

  public profile = signal<EmergencyProfileDto | null>(null);
  public qrCodeDataUrl = signal<string>('');
  public copiedLink = signal<boolean>(false);
  public showEditModal = signal<boolean>(false);
  public isSaving = signal<boolean>(false);
  public saveError = signal<string>('');
  private currentUnifiedId = 'SH-2026-004812';
  private isPublicRoute = false;

  public emergencyForm = this.fb.group({
    bloodType: ['0'],
    emergencyNotes: [''],
    emergencyContactName: [''],
    emergencyContactPhone: ['', [Validators.pattern(/^(\+?[0-9]{8,15})?$/)]]
  });

  ngOnInit(): void {
    const routeId = this.route.snapshot.paramMap.get('id') || this.route.snapshot.paramMap.get('unifiedId');
    this.isPublicRoute = !!routeId;
    const unifiedId = (routeId || this.authService.currentUser()?.unifiedPatientId || 'SH-2026-004812').trim().toUpperCase();
    this.currentUnifiedId = unifiedId;
    this.generateQrCode(unifiedId);

    this.patientService.getEmergencyProfile(unifiedId).subscribe({
      next: (data) => {
        this.profile.set(data);
        if (data.unifiedPatientId) {
          this.currentUnifiedId = data.unifiedPatientId;
          this.generateQrCode(data.unifiedPatientId);
        }
      },
      error: () => {
        // Fallback emergency profile simulation
        this.profile.set({
          id: 'em-1',
          patientId: 'p-1',
          unifiedPatientId: unifiedId,
          fullName: this.authService.currentUser()?.fullName || 'Patient Profile',
          bloodType: 'Unknown',
          emergencyContactName: '',
          emergencyContactPhone: '',
          knownAllergies: [],
          chronicConditions: [],
          activeMedications: []
        });
      }
    });
  }

  canEditEmergency(): boolean {
    if (this.isPublicRoute || !this.authService.isAuthenticated()) return false;
    const pid = this.profile()?.patientId;
    return !!pid && !String(pid).startsWith('p-');
  }

  getHolderName(): string {
    return this.profile()?.patientName || this.profile()?.fullName || '';
  }

  openEditEmergencyModal(): void {
    const p = this.profile();
    this.saveError.set('');
    this.emergencyForm.patchValue({
      bloodType: String(bloodTypeToEnum(p?.bloodType)),
      emergencyNotes: p?.emergencyNotes || '',
      emergencyContactName: p?.emergencyContactName || '',
      emergencyContactPhone: p?.emergencyContactPhone || ''
    });
    this.showEditModal.set(true);
  }

  closeEditModal(): void {
    this.saveError.set('');
    this.showEditModal.set(false);
  }

  onSaveEmergencySubmit(): void {
    if (this.emergencyForm.invalid || this.isSaving()) return;
    const patientId = Number(this.profile()?.patientId || 0);
    if (!patientId) return;

    const val = this.emergencyForm.value;
    this.isSaving.set(true);
    this.saveError.set('');

    this.patientService.updateEmergencyProfile(patientId, {
      bloodType: Number(val.bloodType || 0),
      emergencyNotes: val.emergencyNotes?.trim() || null,
      emergencyContactName: val.emergencyContactName?.trim() || '',
      emergencyContactPhone: val.emergencyContactPhone?.trim() || ''
    }).subscribe({
      next: (updated) => {
        this.profile.set(updated);
        this.isSaving.set(false);
        this.closeEditModal();
        this.toastService.success(
          this.langService.isRtl() ? 'تم تحديث بطاقة الطوارئ بنجاح.' : 'Emergency card updated successfully.'
        );
      },
      error: (err) => {
        this.isSaving.set(false);
        this.saveError.set(err?.error?.message || (this.langService.isRtl()
          ? 'فشل تحديث بيانات الطوارئ. يرجى التحقق من رقم الهاتف.'
          : 'Failed to update emergency profile.'));
      }
    });
  }

  getUnifiedId(): string {
    return this.profile()?.unifiedPatientId || this.currentUnifiedId;
  }

  getBloodTypeDisplay(): string {
    const formatted = formatBloodType(this.profile()?.bloodType);
    if (formatted) return formatted;
    return this.langService.isRtl() ? 'غير محدد' : 'N/A';
  }

  getAllergies(): string[] {
    return this.profile()?.knownAllergies || this.profile()?.allergies || [];
  }

  getConditionsOrNotes(): string[] {
    const list = [...(this.profile()?.chronicConditions || [])];
    const notes = this.profile()?.emergencyNotes?.trim();
    if (notes) list.unshift(notes);
    return list;
  }

  getQrTargetUrl(): string {
    const origin = typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://sehati.health';
    return `${origin}/emergency-public/${encodeURIComponent(this.getUnifiedId())}`;
  }

  private async generateQrCode(unifiedId: string): Promise<void> {
    try {
      const origin = typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : 'https://sehati.health';
      const targetUrl = `${origin}/emergency-public/${encodeURIComponent(unifiedId)}`;
      const dataUrl = await QRCode.toDataURL(targetUrl, {
        width: 240,
        margin: 2,
        errorCorrectionLevel: 'M',
        color: {
          dark: '#0A4D68',
          light: '#FFFFFF'
        }
      });
      this.qrCodeDataUrl.set(dataUrl);
    } catch {
      this.qrCodeDataUrl.set('');
    }
  }

  copyEmergencyLink(): void {
    const url = this.getQrTargetUrl();
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(url).then(() => {
        this.copiedLink.set(true);
        setTimeout(() => this.copiedLink.set(false), 1800);
      });
    }
  }

  printCard(): void {
    if (typeof window !== 'undefined') {
      window.print();
    }
  }
}

