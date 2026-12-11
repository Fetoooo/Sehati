import { Component, OnInit, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { PatientService } from '../../../core/services/patient.service';
import { AuthService } from '../../../core/services/auth.service';
import { LanguageService } from '../../../core/services/language.service';
import { ToastService } from '../../../core/services/toast.service';
import {
  AllergyDto,
  MedicationDto,
  PatientDetailDto,
  ScanDto,
  TestDto,
  bloodTypeToEnum,
  formatBloodType
} from '../../../core/models/patient.models';

type PassportTab = 'allergies' | 'medications' | 'tests' | 'scans' | 'emergency';

@Component({
  selector: 'app-passport',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="passport-page" [class.rtl]="langService.isRtl()">
      <!-- Page Header -->
      <header class="page-header">
        <div class="header-titles">
          <h1 class="page-title">{{ langService.isRtl() ? 'الجواز الطبي الموحد' : 'Unified Medical Passport' }}</h1>
          <p class="page-subtitle">
            {{ langService.isRtl()
            ? 'ملفك الطبي الرقمي الشامل المربوط برقم صِحّتي الموحد عبر كافة العيادات والمستشفيات.'
            : 'Your lifelong digital medical chart synchronized under your Unified Patient ID.' }}
          </p>
        </div>
      </header>

      <!-- Loading State -->
      @if (isLoading()) {
        <div class="loading-state">
          <span class="medic-spinner"></span>
          <p>{{ langService.isRtl() ? 'جاري تحميل السجل الطبي...' : 'Loading medical passport...' }}</p>
        </div>
      }

      <!-- Main Content -->
      @if (!isLoading()) {
        <div class="passport-content">
          <!-- Full-Width Physical Medical Passport Card -->
          <div class="medic-card passport-card">
            <div class="card-top">
              <div class="card-brand">
                <img src="/sehati_logo.png" alt="Sehati Logo" class="card-logo" />
                <div>
                  <span class="brand-ar">صِحّتي</span>
                  <span class="brand-en">SEHATI PASSPORT</span>
                </div>
              </div>
              <div class="card-top-actions">
                <button type="button" class="card-action-btn" (click)="openEditProfileModal()">
                  <span class="material-symbols-outlined">edit</span>
                  <span>{{ langService.isRtl() ? 'تعديل البيانات' : 'Edit Profile' }}</span>
                </button>
                <a routerLink="/emergency" class="qr-shortcut-btn">
                  <span class="material-symbols-outlined">qr_code_2</span>
                  <span>{{ langService.isRtl() ? 'بطاقة الطوارئ QR' : 'Emergency QR' }}</span>
                </a>
                <span class="blood-pill" dir="ltr" [title]="langService.isRtl() ? 'فصيلة الدم' : 'Blood Type'">
                  {{ getBloodTypeDisplay() }}
                </span>
              </div>
            </div>

            <div class="card-body">
              <div class="card-middle-strip">
                <div class="patient-id-display">
                  <span class="id-label">{{ langService.isRtl() ? 'رقم صِحّتي الموحد' : 'UNIFIED PATIENT ID' }}</span>
                  <div class="id-value-row">
                    <span class="id-val" dir="ltr">{{ getUnifiedId() }}</span>
                    <button type="button" class="copy-id-btn" (click)="copyUnifiedId()" [title]="langService.isRtl() ? 'نسخ الرقم الموحد' : 'Copy Unified ID'">
                      <span class="material-symbols-outlined">{{ copiedId() ? 'check' : 'content_copy' }}</span>
                    </button>
                  </div>
                </div>

                <div class="card-quick-summary">
                  <div class="summary-chip">
                    <span class="material-symbols-outlined">contact_phone</span>
                    <div>
                      <span class="chip-label">{{ langService.isRtl() ? 'جهة الاتصال في الطوارئ' : 'Emergency Contact' }}</span>
                      <span class="chip-val">
                        {{ patient()?.emergencyContactName
                          ? patient()!.emergencyContactName
                          : (langService.isRtl() ? 'غير مضافة بعد' : 'Not configured') }}
                      </span>
                    </div>
                  </div>
                  <div class="summary-chip">
                    <span class="material-symbols-outlined">medical_information</span>
                    <div>
                      <span class="chip-label">{{ langService.isRtl() ? 'ملاحظات وحالات مزمنة' : 'Emergency Notes' }}</span>
                      <span class="chip-val">
                        {{ patient()?.emergencyNotes
                          ? patient()!.emergencyNotes
                          : (langService.isRtl() ? 'لا توجد ملاحظات مسجلة' : 'No notes recorded') }}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div class="patient-vitals-row">
                <div class="vital-item">
                  <span class="v-label">{{ langService.isRtl() ? 'الاسم بالكامل' : 'Full Name' }}</span>
                  <span class="v-val">{{ patient()?.fullName || user()?.fullName || '—' }}</span>
                </div>
                <div class="vital-item">
                  <span class="v-label">{{ langService.isRtl() ? 'رقم الهاتف' : 'Phone Number' }}</span>
                  <span class="v-val" dir="ltr">{{ patient()?.phone || patient()?.phoneNumber || user()?.phoneNumber || '—' }}</span>
                </div>
                <div class="vital-item">
                  <span class="v-label">{{ langService.isRtl() ? 'فصيلة الدم' : 'Blood Group' }}</span>
                  <span class="v-val" dir="ltr">{{ getBloodTypeDisplay() }}</span>
                </div>
                <div class="vital-item">
                  <span class="v-label">{{ langService.isRtl() ? 'تاريخ التسجيل' : 'Registered' }}</span>
                  <span class="v-val">{{ (patient()?.createdAt || user()?.createdAt) | date:'mediumDate' }}</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Sub-Resources Tabs -->
          <div class="records-tabs-container">
            <div class="tabs-nav">
              <button
                type="button"
                class="tab-btn"
                [class.active]="activeTab() === 'allergies'"
                (click)="activeTab.set('allergies')"
              >
                <span class="material-symbols-outlined">coronavirus</span>
                <span>{{ langService.isRtl() ? 'الحساسية (' + allergies().length + ')' : 'Allergies (' + allergies().length + ')' }}</span>
              </button>
              <button
                type="button"
                class="tab-btn"
                [class.active]="activeTab() === 'medications'"
                (click)="activeTab.set('medications')"
              >
                <span class="material-symbols-outlined">medication</span>
                <span>{{ langService.isRtl() ? 'الأدوية (' + medications().length + ')' : 'Medications (' + medications().length + ')' }}</span>
              </button>
              <button
                type="button"
                class="tab-btn"
                [class.active]="activeTab() === 'tests'"
                (click)="activeTab.set('tests')"
              >
                <span class="material-symbols-outlined">science</span>
                <span>{{ langService.isRtl() ? 'التحاليل (' + tests().length + ')' : 'Lab Tests (' + tests().length + ')' }}</span>
              </button>
              <button
                type="button"
                class="tab-btn"
                [class.active]="activeTab() === 'scans'"
                (click)="activeTab.set('scans')"
              >
                <span class="material-symbols-outlined">radiology</span>
                <span>{{ langService.isRtl() ? 'الأشعات (' + scans().length + ')' : 'Imaging & Scans (' + scans().length + ')' }}</span>
              </button>
              <button
                type="button"
                class="tab-btn"
                [class.active]="activeTab() === 'emergency'"
                (click)="activeTab.set('emergency')"
              >
                <span class="material-symbols-outlined">emergency</span>
                <span>{{ langService.isRtl() ? 'الطوارئ والحالات المزمنة' : 'Emergency & Chronic Info' }}</span>
              </button>
            </div>

            <!-- Tab Content: Allergies -->
            @if (activeTab() === 'allergies') {
              <div class="tab-pane">
                <div class="pane-header">
                  <h3>{{ langService.isRtl() ? 'سجل الحساسية الموثق' : 'Verified Allergy Profile' }}</h3>
                  <button type="button" class="medic-btn btn-secondary btn-sm" (click)="toggleModal('allergy', true)">
                    <span class="material-symbols-outlined">add</span>
                    <span>{{ langService.isRtl() ? 'إضافة حساسية' : 'Add Allergy' }}</span>
                  </button>
                </div>
                @if (allergies().length === 0) {
                  <div class="empty-state">
                    <span class="material-symbols-outlined empty-icon">check_circle</span>
                    <p>{{ langService.isRtl() ? 'لا توجد حساسية دوائية أو غذائية مسجلة.' : 'No known drug or environmental allergies recorded.' }}</p>
                  </div>
                }
                @if (allergies().length > 0) {
                  <div class="records-grid">
                    @for (item of allergies(); track item.allergyId || item.id || $index) {
                      <div class="medic-card record-card allergy-card">
                        <div class="record-top">
                          <span class="record-title">{{ getAllergyName(item) }}</span>
                          <div class="record-top-actions">
                            <span class="medic-badge badge-danger">{{ formatSeverityLabel(getAllergySeverity(item)) }}</span>
                            @if (item.allergyId || item.id) {
                              <button type="button" class="icon-delete-btn" (click)="deleteAllergy(item)" [title]="langService.isRtl() ? 'حذف' : 'Delete'">
                                <span class="material-symbols-outlined">delete_outline</span>
                              </button>
                            }
                          </div>
                        </div>
                        <p class="record-desc"><strong>{{ langService.isRtl() ? 'رد الفعل:' : 'Reaction:' }}</strong> {{ item.reaction }}</p>
                        @if (item.diagnosedDate) {
                          <div class="record-meta">
                            <span>{{ item.diagnosedDate | date:'mediumDate' }}</span>
                          </div>
                        }
                      </div>
                    }
                  </div>
                }
              </div>
            }

            <!-- Tab Content: Medications -->
            @if (activeTab() === 'medications') {
              <div class="tab-pane">
                <div class="pane-header">
                  <h3>{{ langService.isRtl() ? 'الأدوية الحالية والمزمنة' : 'Current & Chronic Medications' }}</h3>
                  <button type="button" class="medic-btn btn-secondary btn-sm" (click)="toggleModal('medication', true)">
                    <span class="material-symbols-outlined">add</span>
                    <span>{{ langService.isRtl() ? 'إضافة دواء' : 'Add Medication' }}</span>
                  </button>
                </div>
                @if (medications().length === 0) {
                  <div class="empty-state">
                    <span class="material-symbols-outlined empty-icon">pill</span>
                    <p>{{ langService.isRtl() ? 'لا توجد أدوية حالية مسجلة.' : 'No active medications recorded.' }}</p>
                  </div>
                }
                @if (medications().length > 0) {
                  <div class="records-grid">
                    @for (med of medications(); track med.medicationId || med.id || $index) {
                      <div class="medic-card record-card">
                        <div class="record-top">
                          <span class="record-title">{{ med.medicationName || med.name }}</span>
                          <div class="record-top-actions">
                            <span class="medic-badge" [class.badge-success]="med.isActive" [class.badge-info]="!med.isActive">
                              {{ med.isActive ? (langService.isRtl() ? 'ساري' : 'Active') : (langService.isRtl() ? 'سابق' : 'Historic') }}
                            </span>
                            @if (med.medicationId || med.id) {
                              <button type="button" class="icon-delete-btn" (click)="deleteMedication(med)" [title]="langService.isRtl() ? 'حذف' : 'Delete'">
                                <span class="material-symbols-outlined">delete_outline</span>
                              </button>
                            }
                          </div>
                        </div>
                        <p class="record-desc"><strong>{{ langService.isRtl() ? 'الجرعة:' : 'Dosage:' }}</strong> {{ med.dosage }} - {{ med.frequency }}</p>
                        <div class="record-meta">
                          <span>{{ langService.isRtl() ? 'من:' : 'Started:' }} {{ med.startDate | date:'mediumDate' }}</span>
                          @if (med.prescribedBy || med.notes) {
                            <span> • {{ med.prescribedBy || med.notes }}</span>
                          }
                        </div>
                      </div>
                    }
                  </div>
                }
              </div>
            }

            <!-- Tab Content: Lab Tests -->
            @if (activeTab() === 'tests') {
              <div class="tab-pane">
                <div class="pane-header">
                  <h3>{{ langService.isRtl() ? 'التحاليل المعملية' : 'Diagnostic Pathology Reports' }}</h3>
                  <button type="button" class="medic-btn btn-secondary btn-sm" (click)="toggleModal('test', true)">
                    <span class="material-symbols-outlined">add</span>
                    <span>{{ langService.isRtl() ? 'إضافة تحليل' : 'Add Lab Test' }}</span>
                  </button>
                </div>
                @if (tests().length === 0) {
                  <div class="empty-state">
                    <span class="material-symbols-outlined empty-icon">science</span>
                    <p>{{ langService.isRtl() ? 'لا توجد نتائج تحاليل معملية مسجلة.' : 'No laboratory test results recorded.' }}</p>
                  </div>
                }
                @if (tests().length > 0) {
                  <div class="records-grid">
                    @for (t of tests(); track t.testId || t.id || $index) {
                      <div class="medic-card record-card">
                        <div class="record-top">
                          <span class="record-title">{{ t.testName }}</span>
                          <div class="record-top-actions">
                            <span class="test-date">{{ t.testDate | date:'mediumDate' }}</span>
                            @if (t.testId || t.id) {
                              <button type="button" class="icon-delete-btn" (click)="deleteTest(t)" [title]="langService.isRtl() ? 'حذف' : 'Delete'">
                                <span class="material-symbols-outlined">delete_outline</span>
                              </button>
                            }
                          </div>
                        </div>
                        <div class="test-result-box">
                          <span class="res-val"><strong>{{ langService.isRtl() ? 'النتيجة:' : 'Result:' }}</strong> {{ t.result || '—' }}</span>
                          @if (t.normalRange) {
                            <span class="res-range">({{ langService.isRtl() ? 'المعدل الطبيعي:' : 'Normal:' }} {{ t.normalRange }})</span>
                          }
                        </div>
                        @if (t.laboratoryName || t.notes) {
                          <div class="record-meta">
                            <span>{{ t.laboratoryName || t.notes }}</span>
                          </div>
                        }
                      </div>
                    }
                  </div>
                }
              </div>
            }

            <!-- Tab Content: Imaging & Scans -->
            @if (activeTab() === 'scans') {
              <div class="tab-pane">
                <div class="pane-header">
                  <h3>{{ langService.isRtl() ? 'الأشعات والتقارير التصويرية' : 'Diagnostic Radiology & Scans' }}</h3>
                  <button type="button" class="medic-btn btn-secondary btn-sm" (click)="toggleModal('scan', true)">
                    <span class="material-symbols-outlined">add</span>
                    <span>{{ langService.isRtl() ? 'إضافة أشعة' : 'Add Scan' }}</span>
                  </button>
                </div>
                @if (scans().length === 0) {
                  <div class="empty-state">
                    <span class="material-symbols-outlined empty-icon">radiology</span>
                    <p>{{ langService.isRtl() ? 'لا توجد أشعات مسجلة.' : 'No imaging scans recorded.' }}</p>
                  </div>
                }
                @if (scans().length > 0) {
                  <div class="records-grid">
                    @for (s of scans(); track s.scanId || s.id || $index) {
                      <div class="medic-card record-card">
                        <div class="record-top">
                          <span class="record-title">{{ s.scanType }}{{ s.bodyPart ? ' - ' + s.bodyPart : '' }}</span>
                          <div class="record-top-actions">
                            <span class="test-date">{{ s.scanDate | date:'mediumDate' }}</span>
                            @if (s.scanId || s.id) {
                              <button type="button" class="icon-delete-btn" (click)="deleteScan(s)" [title]="langService.isRtl() ? 'حذف' : 'Delete'">
                                <span class="material-symbols-outlined">delete_outline</span>
                              </button>
                            }
                          </div>
                        </div>
                        <p class="record-desc"><strong>{{ langService.isRtl() ? 'التقرير:' : 'Findings:' }}</strong> {{ s.result || s.findings || '—' }}</p>
                        @if (s.imagingCenter || s.notes) {
                          <div class="record-meta">
                            <span>{{ s.imagingCenter || s.notes }}</span>
                          </div>
                        }
                      </div>
                    }
                  </div>
                }
              </div>
            }

            <!-- Tab Content: Emergency Notes, Chronic Conditions & Contact -->
            @if (activeTab() === 'emergency') {
              <div class="tab-pane">
                <div class="pane-header">
                  <h3>{{ langService.isRtl() ? 'بيانات الطوارئ والحالات المزمنة وجهات الاتصال' : 'Emergency Notes, Chronic Conditions & Contact' }}</h3>
                  <button type="button" class="medic-btn btn-secondary btn-sm" (click)="openEditProfileModal()">
                    <span class="material-symbols-outlined">edit</span>
                    <span>{{ langService.isRtl() ? 'تعديل بيانات الطوارئ' : 'Edit Emergency Info' }}</span>
                  </button>
                </div>

                <div class="emergency-info-grid">
                  <div class="medic-card em-info-card">
                    <div class="em-card-head">
                      <span class="material-symbols-outlined em-ico blood">water_drop</span>
                      <h4>{{ langService.isRtl() ? 'فصيلة الدم المعتمدة' : 'Blood Group' }}</h4>
                    </div>
                    <p class="em-card-value" dir="ltr">{{ getBloodTypeDisplay() }}</p>
                    <span class="em-card-hint">{{ langService.isRtl() ? 'تظهر مباشرة على بطاقة الطوارئ QR' : 'Displayed prominently on your Emergency QR card' }}</span>
                  </div>

                  <div class="medic-card em-info-card">
                    <div class="em-card-head">
                      <span class="material-symbols-outlined em-ico notes">medical_information</span>
                      <h4>{{ langService.isRtl() ? 'ملاحظات وحالات مزمنة' : 'Emergency Notes & Chronic Conditions' }}</h4>
                    </div>
                    <p class="em-card-body">
                      {{ patient()?.emergencyNotes
                        ? patient()!.emergencyNotes
                        : (langService.isRtl() ? 'لم يتم تسجيل ملاحظات أو أمراض مزمنة بعد. اضغط على تعديل لإضافتها.' : 'No chronic conditions or emergency notes recorded yet.') }}
                    </p>
                  </div>

                  <div class="medic-card em-info-card">
                    <div class="em-card-head">
                      <span class="material-symbols-outlined em-ico contact">contact_phone</span>
                      <h4>{{ langService.isRtl() ? 'جهة الاتصال في الطوارئ' : 'Emergency Contact' }}</h4>
                    </div>
                    <p class="em-card-value">{{ patient()?.emergencyContactName || (langService.isRtl() ? 'غير محدد' : 'Not Specified') }}</p>
                    @if (patient()?.emergencyContactPhone) {
                      <span class="em-card-phone" dir="ltr">{{ patient()!.emergencyContactPhone }}</span>
                    }
                  </div>
                </div>
              </div>
            }
          </div>
        </div>
      }

      <!-- Modal 1: Edit Personal Profile, Blood Type & Emergency Info -->
      @if (activeModal() === 'profile') {
        <div class="modal-backdrop">
          <div class="medic-card modal-dialog modal-lg">
            <div class="modal-header">
              <h3>{{ langService.isRtl() ? 'تعديل البيانات الشخصية وبيانات الطوارئ' : 'Edit Profile & Emergency Details' }}</h3>
              <button type="button" class="close-btn" (click)="closeModal()">&times;</button>
            </div>
            <form [formGroup]="profileForm" (ngSubmit)="onSaveProfileSubmit()">
              <div class="form-row-2">
                <div class="medic-form-group">
                  <label class="medic-label">{{ langService.isRtl() ? 'الاسم بالكامل' : 'Full Name' }} <span class="req">*</span></label>
                  <input class="medic-input" formControlName="fullName" />
                </div>
                <div class="medic-form-group">
                  <label class="medic-label">{{ langService.isRtl() ? 'رقم الهاتف' : 'Phone Number' }} <span class="req">*</span></label>
                  <input class="medic-input" dir="ltr" formControlName="phone" placeholder="01012345678" />
                </div>
              </div>

              <div class="form-row-2">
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
                  <label class="medic-label">{{ langService.isRtl() ? 'اسم جهة الاتصال في الطوارئ' : 'Emergency Contact Name' }}</label>
                  <input class="medic-input" formControlName="emergencyContactName" [placeholder]="langService.isRtl() ? 'مثال: أحمد محمد (الأخ)' : 'e.g. Ahmed Mohamed (Brother)'" />
                </div>
              </div>

              <div class="form-row-2">
                <div class="medic-form-group">
                  <label class="medic-label">{{ langService.isRtl() ? 'هاتف جهة الاتصال في الطوارئ' : 'Emergency Contact Phone' }}</label>
                  <input class="medic-input" dir="ltr" formControlName="emergencyContactPhone" placeholder="01012345678" />
                </div>
                <div class="medic-form-group">
                  <label class="medic-label">{{ langService.isRtl() ? 'العنوان' : 'Address' }}</label>
                  <input class="medic-input" formControlName="address" [placeholder]="langService.isRtl() ? 'القاهرة، مصر' : 'Cairo, Egypt'" />
                </div>
              </div>

              <div class="medic-form-group">
                <label class="medic-label">{{ langService.isRtl() ? 'ملاحظات وحالات مزمنة (تظهر في بطاقة الطوارئ)' : 'Chronic Conditions & Emergency Notes' }}</label>
                <textarea
                  class="medic-textarea"
                  rows="3"
                  formControlName="emergencyNotes"
                  [placeholder]="langService.isRtl() ? 'مثال: السكري من النوع الثاني، ضغط الدم، جهاز منظم ضربات القلب...' : 'e.g. Type 2 Diabetes, Hypertension, Cardiac pacemaker...'"
                ></textarea>
              </div>

              @if (saveError()) {
                <div class="modal-error-banner">
                  <span class="material-symbols-outlined">error_outline</span>
                  <span>{{ saveError() }}</span>
                </div>
              }
              <div class="modal-actions">
                <button type="button" class="medic-btn btn-outline" (click)="closeModal()" [disabled]="isSaving()">
                  {{ langService.isRtl() ? 'إلغاء' : 'Cancel' }}
                </button>
                <button type="submit" class="medic-btn btn-primary" [disabled]="profileForm.invalid || isSaving()">
                  @if (isSaving()) { <span class="btn-spinner"></span> }
                  <span>{{ langService.isRtl() ? 'حفظ التغييرات' : 'Save Changes' }}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      }

      <!-- Modal 2: Add Allergy -->
      @if (activeModal() === 'allergy') {
        <div class="modal-backdrop">
          <div class="medic-card modal-dialog">
            <div class="modal-header">
              <h3>{{ langService.isRtl() ? 'إضافة حساسية جديدة' : 'Add New Allergy' }}</h3>
              <button type="button" class="close-btn" (click)="closeModal()">&times;</button>
            </div>
            <form [formGroup]="allergyForm" (ngSubmit)="onAddAllergySubmit()">
              <div class="medic-form-group">
                <label class="medic-label">{{ langService.isRtl() ? 'المادة المسببة' : 'Substance' }} <span class="req">*</span></label>
                <input class="medic-input" formControlName="substance" placeholder="e.g. Penicillin, Peanuts" />
              </div>
              <div class="medic-form-group">
                <label class="medic-label">{{ langService.isRtl() ? 'الأعراض / رد الفعل' : 'Reaction' }} <span class="req">*</span></label>
                <input class="medic-input" formControlName="reaction" placeholder="e.g. Skin rash, Anaphylaxis" />
              </div>
              <div class="medic-form-group">
                <label class="medic-label">{{ langService.isRtl() ? 'درجة الخطورة' : 'Severity' }} <span class="req">*</span></label>
                <select class="medic-select" formControlName="severity">
                  <option value="Mild">{{ langService.isRtl() ? 'طفيفة' : 'Mild' }}</option>
                  <option value="Moderate">{{ langService.isRtl() ? 'متوسطة' : 'Moderate' }}</option>
                  <option value="Severe">{{ langService.isRtl() ? 'خطيرة' : 'Severe' }}</option>
                </select>
              </div>
              @if (saveError()) {
                <div class="modal-error-banner">
                  <span class="material-symbols-outlined">error_outline</span>
                  <span>{{ saveError() }}</span>
                </div>
              }
              <div class="modal-actions">
                <button type="button" class="medic-btn btn-outline" (click)="closeModal()" [disabled]="isSaving()">
                  {{ langService.isRtl() ? 'إلغاء' : 'Cancel' }}
                </button>
                <button type="submit" class="medic-btn btn-primary" [disabled]="allergyForm.invalid || isSaving()">
                  @if (isSaving()) { <span class="btn-spinner"></span> }
                  <span>{{ langService.isRtl() ? 'حفظ' : 'Save' }}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      }

      <!-- Modal 3: Add Medication -->
      @if (activeModal() === 'medication') {
        <div class="modal-backdrop">
          <div class="medic-card modal-dialog">
            <div class="modal-header">
              <h3>{{ langService.isRtl() ? 'إضافة دواء جديد' : 'Add Medication' }}</h3>
              <button type="button" class="close-btn" (click)="closeModal()">&times;</button>
            </div>
            <form [formGroup]="medicationForm" (ngSubmit)="onAddMedicationSubmit()">
              <div class="medic-form-group">
                <label class="medic-label">{{ langService.isRtl() ? 'اسم الدواء والتركيز' : 'Medication Name' }} <span class="req">*</span></label>
                <input class="medic-input" formControlName="medicationName" placeholder="e.g. Metformin 500mg" />
              </div>
              <div class="form-row-2">
                <div class="medic-form-group">
                  <label class="medic-label">{{ langService.isRtl() ? 'الجرعة' : 'Dosage' }} <span class="req">*</span></label>
                  <input class="medic-input" formControlName="dosage" placeholder="e.g. 1 tablet" />
                </div>
                <div class="medic-form-group">
                  <label class="medic-label">{{ langService.isRtl() ? 'التكرار' : 'Frequency' }} <span class="req">*</span></label>
                  <input class="medic-input" formControlName="frequency" placeholder="e.g. Twice daily" />
                </div>
              </div>
              <div class="form-row-2">
                <div class="medic-form-group">
                  <label class="medic-label">{{ langService.isRtl() ? 'تاريخ البدء' : 'Start Date' }} <span class="req">*</span></label>
                  <input type="date" class="medic-input" formControlName="startDate" />
                </div>
                <div class="medic-form-group">
                  <label class="medic-label">{{ langService.isRtl() ? 'تاريخ الانتهاء (اختياري)' : 'End Date (Optional)' }}</label>
                  <input type="date" class="medic-input" formControlName="endDate" />
                </div>
              </div>
              <div class="medic-form-group">
                <label class="medic-label">{{ langService.isRtl() ? 'ملاحظات الطبيب / الاستخدام' : 'Notes' }}</label>
                <input class="medic-input" formControlName="notes" [placeholder]="langService.isRtl() ? 'بعد الأكل' : 'After meals'" />
              </div>
              @if (saveError()) {
                <div class="modal-error-banner">
                  <span class="material-symbols-outlined">error_outline</span>
                  <span>{{ saveError() }}</span>
                </div>
              }
              <div class="modal-actions">
                <button type="button" class="medic-btn btn-outline" (click)="closeModal()" [disabled]="isSaving()">
                  {{ langService.isRtl() ? 'إلغاء' : 'Cancel' }}
                </button>
                <button type="submit" class="medic-btn btn-primary" [disabled]="medicationForm.invalid || isSaving()">
                  @if (isSaving()) { <span class="btn-spinner"></span> }
                  <span>{{ langService.isRtl() ? 'حفظ الدواء' : 'Save Medication' }}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      }

      <!-- Modal 4: Add Lab Test -->
      @if (activeModal() === 'test') {
        <div class="modal-backdrop">
          <div class="medic-card modal-dialog">
            <div class="modal-header">
              <h3>{{ langService.isRtl() ? 'إضافة نتيجة تحليل معملي' : 'Add Lab Test Result' }}</h3>
              <button type="button" class="close-btn" (click)="closeModal()">&times;</button>
            </div>
            <form [formGroup]="testForm" (ngSubmit)="onAddTestSubmit()">
              <div class="medic-form-group">
                <label class="medic-label">{{ langService.isRtl() ? 'اسم التحليل' : 'Test Name' }} <span class="req">*</span></label>
                <input class="medic-input" formControlName="testName" placeholder="e.g. HbA1c, CBC" />
              </div>
              <div class="form-row-2">
                <div class="medic-form-group">
                  <label class="medic-label">{{ langService.isRtl() ? 'تاريخ التحليل' : 'Test Date' }} <span class="req">*</span></label>
                  <input type="date" class="medic-input" formControlName="testDate" />
                </div>
                <div class="medic-form-group">
                  <label class="medic-label">{{ langService.isRtl() ? 'النتيجة' : 'Result' }} <span class="req">*</span></label>
                  <input class="medic-input" formControlName="result" placeholder="e.g. 6.2%" />
                </div>
              </div>
              <div class="medic-form-group">
                <label class="medic-label">{{ langService.isRtl() ? 'اسم المعمل / ملاحظات' : 'Lab Name / Notes' }}</label>
                <input class="medic-input" formControlName="notes" [placeholder]="langService.isRtl() ? 'معمل المختبر - ضمن المعدل الطبيعي' : 'Lab name or remarks'" />
              </div>
              @if (saveError()) {
                <div class="modal-error-banner">
                  <span class="material-symbols-outlined">error_outline</span>
                  <span>{{ saveError() }}</span>
                </div>
              }
              <div class="modal-actions">
                <button type="button" class="medic-btn btn-outline" (click)="closeModal()" [disabled]="isSaving()">
                  {{ langService.isRtl() ? 'إلغاء' : 'Cancel' }}
                </button>
                <button type="submit" class="medic-btn btn-primary" [disabled]="testForm.invalid || isSaving()">
                  @if (isSaving()) { <span class="btn-spinner"></span> }
                  <span>{{ langService.isRtl() ? 'حفظ التحليل' : 'Save Lab Test' }}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      }

      <!-- Modal 5: Add Scan -->
      @if (activeModal() === 'scan') {
        <div class="modal-backdrop">
          <div class="medic-card modal-dialog">
            <div class="modal-header">
              <h3>{{ langService.isRtl() ? 'إضافة أشعة وتقرير تصويري' : 'Add Imaging Scan' }}</h3>
              <button type="button" class="close-btn" (click)="closeModal()">&times;</button>
            </div>
            <form [formGroup]="scanForm" (ngSubmit)="onAddScanSubmit()">
              <div class="medic-form-group">
                <label class="medic-label">{{ langService.isRtl() ? 'نوع الأشعة' : 'Scan Type' }} <span class="req">*</span></label>
                <input class="medic-input" formControlName="scanType" placeholder="e.g. Chest X-Ray, Brain MRI" />
              </div>
              <div class="form-row-2">
                <div class="medic-form-group">
                  <label class="medic-label">{{ langService.isRtl() ? 'تاريخ الأشعة' : 'Scan Date' }} <span class="req">*</span></label>
                  <input type="date" class="medic-input" formControlName="scanDate" />
                </div>
                <div class="medic-form-group">
                  <label class="medic-label">{{ langService.isRtl() ? 'النتيجة / التقرير' : 'Findings / Result' }} <span class="req">*</span></label>
                  <input class="medic-input" formControlName="result" [placeholder]="langService.isRtl() ? 'نتيجة الأشعة' : 'Normal / Clear'" />
                </div>
              </div>
              <div class="medic-form-group">
                <label class="medic-label">{{ langService.isRtl() ? 'مركز الأشعة / ملاحظات' : 'Imaging Center / Notes' }}</label>
                <input class="medic-input" formControlName="notes" [placeholder]="langService.isRtl() ? 'مركز كايرو سكان' : 'Imaging center or notes'" />
              </div>
              @if (saveError()) {
                <div class="modal-error-banner">
                  <span class="material-symbols-outlined">error_outline</span>
                  <span>{{ saveError() }}</span>
                </div>
              }
              <div class="modal-actions">
                <button type="button" class="medic-btn btn-outline" (click)="closeModal()" [disabled]="isSaving()">
                  {{ langService.isRtl() ? 'إلغاء' : 'Cancel' }}
                </button>
                <button type="submit" class="medic-btn btn-primary" [disabled]="scanForm.invalid || isSaving()">
                  @if (isSaving()) { <span class="btn-spinner"></span> }
                  <span>{{ langService.isRtl() ? 'حفظ الأشعة' : 'Save Scan' }}</span>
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
    .passport-page {
      display: flex;
      flex-direction: column;
      gap: 1.75rem;

      &.rtl {
        direction: rtl;
        text-align: right;
      }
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
    }

    .loading-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 1rem;
      padding: 3rem;
      color: var(--color-text-muted);
    }

    /* Physical Passport Card */
    .passport-card {
      background: linear-gradient(135deg, var(--color-primary-dark) 0%, var(--color-primary-base) 100%);
      color: #FFFFFF;
      border: 1px solid rgba(255, 255, 255, 0.2);
      border-radius: var(--radius-card);
      padding: 1.75rem 2rem;
      box-shadow: var(--shadow-card);
      position: relative;
      overflow: hidden;

      &::after {
        content: '';
        position: absolute;
        bottom: -50px;
        right: -50px;
        width: 180px;
        height: 180px;
        border-radius: 50%;
        background: radial-gradient(circle, rgba(5, 191, 219, 0.35) 0%, transparent 70%);
        pointer-events: none;
      }
    }

    .card-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      flex-wrap: wrap;
      margin-bottom: 1.35rem;
    }

    .card-top-actions {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 0.6rem;
    }

    .card-brand {
      display: flex;
      align-items: center;
      gap: 0.75rem;

      .card-logo {
        width: 44px;
        height: 44px;
        border-radius: 10px;
        background: #FFFFFF;
        padding: 2px;
      }

      .brand-ar {
        display: block;
        font-family: var(--font-arabic);
        font-size: 1.2rem;
        font-weight: 800;
        line-height: 1.1;
      }

      .brand-en {
        display: block;
        font-size: 0.75rem;
        font-weight: 700;
        letter-spacing: 0.15em;
        opacity: 0.85;
      }
    }

    .card-action-btn {
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
      height: 36px;
      padding: 0 0.9rem;
      border-radius: 9999px;
      border: 1px solid rgba(255, 255, 255, 0.3);
      background: rgba(255, 255, 255, 0.14);
      color: #FFFFFF;
      font-size: 0.82rem;
      font-weight: 700;
      cursor: pointer;
      transition: all 0.18s ease;

      .material-symbols-outlined { font-size: 1rem; }
      &:hover { background: rgba(255, 255, 255, 0.25); }
    }

    .qr-shortcut-btn {
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      height: 36px;
      padding: 0 0.9rem;
      border-radius: 9999px;
      background: #FFFFFF;
      color: #073B50;
      font-size: 0.82rem;
      font-weight: 800;
      text-decoration: none;
      transition: transform 0.15s ease, box-shadow 0.15s ease;

      .material-symbols-outlined { font-size: 1.05rem; color: #DC2626; }
      &:hover { transform: translateY(-1px); box-shadow: 0 4px 12px rgba(0, 0, 0, 0.18); }
    }

    .blood-pill {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      height: 36px;
      background: #DC2626;
      color: #FFFFFF;
      font-weight: 800;
      font-size: 0.95rem;
      padding: 0 1rem;
      border-radius: var(--radius-pill);
      border: 2px solid rgba(255, 255, 255, 0.4);
      white-space: nowrap;
    }

    .card-middle-strip {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1.25rem;
      flex-wrap: wrap;
      margin-bottom: 1.25rem;
    }

    .patient-id-display {
      display: flex;
      flex-direction: column;
      gap: 0.25rem;

      .id-label {
        font-size: 0.75rem;
        font-weight: 700;
        letter-spacing: 0.1em;
        opacity: 0.85;
      }

      .id-value-row {
        display: flex;
        align-items: center;
        gap: 0.55rem;
      }

      .id-val {
        font-family: monospace;
        font-size: clamp(1.25rem, 4.8vw, 1.85rem);
        font-weight: 800;
        color: var(--color-primary-accent);
        letter-spacing: 0.05em;
        word-break: break-all;
      }
    }

    .copy-id-btn {
      width: 30px;
      height: 30px;
      border-radius: 8px;
      border: 1px solid rgba(255, 255, 255, 0.24);
      background: rgba(255, 255, 255, 0.12);
      color: #FFFFFF;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: background 0.15s ease;

      .material-symbols-outlined { font-size: 1rem; }
      &:hover { background: rgba(255, 255, 255, 0.24); }
    }

    .card-quick-summary {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 0.75rem;
    }

    .summary-chip {
      display: flex;
      align-items: center;
      gap: 0.6rem;
      background: rgba(255, 255, 255, 0.1);
      border: 1px solid rgba(255, 255, 255, 0.16);
      border-radius: 12px;
      padding: 0.55rem 0.9rem;
      max-width: 260px;

      .material-symbols-outlined {
        font-size: 1.2rem;
        color: #7CE8F8;
        flex-shrink: 0;
      }

      .chip-label {
        display: block;
        font-size: 0.68rem;
        opacity: 0.8;
      }

      .chip-val {
        display: block;
        font-size: 0.82rem;
        font-weight: 700;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        max-width: 190px;
      }
    }

    .patient-vitals-row {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 1.25rem;
      padding-top: 1.15rem;
      border-top: 1px solid rgba(255, 255, 255, 0.2);

      .vital-item {
        display: flex;
        flex-direction: column;
        gap: 0.2rem;

        .v-label {
          font-size: 0.75rem;
          opacity: 0.8;
        }

        .v-val {
          font-size: 1rem;
          font-weight: 700;
          width: fit-content;
        }
      }
    }

    /* Tabs & Panels */
    .records-tabs-container {
      display: flex;
      flex-direction: column;
      gap: 1.25rem;
    }

    .tabs-nav {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      background: var(--color-surface-card);
      border: 1px solid var(--color-border-subtle);
      border-radius: var(--radius-md);
      padding: 0.35rem;
      overflow-x: auto;
    }

    .tab-btn {
      display: inline-flex;
      align-items: center;
      gap: 0.45rem;
      padding: 0.65rem 1.15rem;
      border-radius: var(--radius-sm);
      border: none;
      background: transparent;
      color: var(--color-text-muted);
      font-size: 0.9rem;
      font-weight: 600;
      cursor: pointer;
      white-space: nowrap;
      transition: all 0.2s ease;

      .material-symbols-outlined {
        font-size: 1.15rem;
      }

      &:hover {
        color: var(--color-primary-base);
      }

      &.active {
        background: var(--color-primary-surface);
        color: var(--color-primary-dark);
      }
    }

    .dark-theme .tab-btn.active {
      background: var(--color-surface-tint);
      color: var(--color-primary-accent);
    }

    .pane-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 0.75rem;
      margin-bottom: 1rem;

      h3 {
        font-size: 1.2rem;
        font-weight: 700;
        color: var(--color-text-main);
      }
    }

    .records-grid,
    .emergency-info-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr));
      gap: 1.25rem;
    }

    .record-card {
      display: flex;
      flex-direction: column;
      gap: 0.65rem;

      .record-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.5rem;
      }

      .record-top-actions {
        display: inline-flex;
        align-items: center;
        gap: 0.4rem;
      }

      .record-title {
        font-size: 1.05rem;
        font-weight: 700;
        color: var(--color-text-main);
      }

      .record-desc {
        font-size: 0.875rem;
        color: var(--color-text-muted);
        line-height: 1.5;
      }

      .record-meta {
        font-size: 0.775rem;
        color: var(--color-text-muted);
        margin-top: 0.25rem;
      }
    }

    .em-info-card {
      display: flex;
      flex-direction: column;
      gap: 0.6rem;

      .em-card-head {
        display: flex;
        align-items: center;
        gap: 0.55rem;

        h4 {
          margin: 0;
          font-size: 1rem;
          font-weight: 800;
          color: var(--color-text-main);
        }
      }

      .em-ico {
        width: 34px;
        height: 34px;
        border-radius: 10px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 1.15rem;

        &.blood { background: rgba(220, 38, 38, 0.12); color: #DC2626; }
        &.notes { background: rgba(8, 131, 149, 0.12); color: #088395; }
        &.contact { background: rgba(16, 185, 129, 0.12); color: #059669; }
      }

      .em-card-value {
        font-size: 1.15rem;
        font-weight: 800;
        color: var(--color-text-brand);
        margin: 0;
        width: fit-content;
      }

      .em-card-body {
        font-size: 0.9rem;
        color: var(--color-text-muted);
        line-height: 1.55;
        margin: 0;
      }

      .em-card-phone {
        font-family: monospace;
        font-size: 0.95rem;
        font-weight: 700;
        color: var(--color-primary-base);
        width: fit-content;
      }

      .em-card-hint {
        font-size: 0.78rem;
        color: var(--color-text-muted);
      }
    }

    .icon-delete-btn {
      width: 28px;
      height: 28px;
      border-radius: 8px;
      border: 1px solid var(--color-border-subtle);
      background: transparent;
      color: var(--color-text-muted);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: all 0.15s ease;

      .material-symbols-outlined { font-size: 1rem; }
      &:hover { color: #DC2626; border-color: rgba(220, 38, 38, 0.35); background: rgba(220, 38, 38, 0.08); }
    }

    .empty-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 3rem 1.5rem;
      background: var(--color-surface-card);
      border: 1px dashed var(--color-border-subtle);
      border-radius: var(--radius-card);
      color: var(--color-text-muted);
      text-align: center;
      gap: 0.75rem;

      .empty-icon {
        font-size: 2.5rem;
        color: var(--color-status-success);
      }
    }

    /* Modals */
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
      max-height: 92vh;
      overflow-y: auto;
      padding: 1.75rem;

      &.modal-lg {
        max-width: 640px;
      }
    }

    .modal-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 1.25rem;

      h3 {
        margin: 0;
        font-size: 1.15rem;
        font-weight: 800;
        color: var(--color-text-main);
      }

      .close-btn {
        background: none;
        border: none;
        font-size: 1.5rem;
        cursor: pointer;
        color: var(--color-text-muted);
      }
    }

    .form-row-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0.85rem;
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

      &:focus {
        outline: none;
        border-color: var(--color-primary-base);
      }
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

      .material-symbols-outlined { font-size: 1.1rem; }
    }

    .modal-actions {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 0.75rem;
      margin-top: 1.35rem;
    }

    .btn-spinner {
      width: 15px;
      height: 15px;
      border: 2px solid rgba(255, 255, 255, 0.35);
      border-top-color: #FFFFFF;
      border-radius: 50%;
      animation: spin 0.75s linear infinite;
    }

    @keyframes spin {
      to { transform: rotate(360deg); }
    }

    @media (max-width: 900px) {
      .patient-vitals-row {
        grid-template-columns: repeat(2, 1fr);
      }
    }

    @media (max-width: 640px) {
      .passport-card {
        padding: 1.25rem;
      }

      .tabs-nav {
        flex-wrap: wrap;
        overflow-x: visible;
      }

      .tab-btn {
        flex: 1 1 auto;
        justify-content: center;
        padding: 0.55rem 0.75rem;
        font-size: 0.84rem;
      }

      .summary-chip {
        max-width: 100%;
        width: 100%;
      }

      .summary-chip .chip-val {
        max-width: none;
      }

      .patient-vitals-row,
      .form-row-2,
      .records-grid,
      .emergency-info-grid {
        grid-template-columns: 1fr;
      }

      .modal-actions {
        flex-direction: column-reverse;
        align-items: stretch;
      }
    }
  `]
})
export class PassportComponent implements OnInit {
  private patientService = inject(PatientService);
  private authService = inject(AuthService);
  private toastService = inject(ToastService);
  public langService = inject(LanguageService);
  private fb = inject(FormBuilder);

  public user = this.authService.currentUser;
  public patient = signal<PatientDetailDto | null>(null);
  public allergies = signal<AllergyDto[]>([]);
  public medications = signal<MedicationDto[]>([]);
  public tests = signal<TestDto[]>([]);
  public scans = signal<ScanDto[]>([]);

  public isLoading = signal<boolean>(true);
  public isSaving = signal<boolean>(false);
  public saveError = signal<string>('');
  public copiedId = signal<boolean>(false);
  public activeTab = signal<PassportTab>('allergies');
  public activeModal = signal<'profile' | 'allergy' | 'medication' | 'test' | 'scan' | null>(null);

  private todayIso(): string {
    return new Date().toISOString().split('T')[0];
  }

  public profileForm = this.fb.group({
    fullName: ['', [Validators.required, Validators.minLength(2)]],
    phone: ['', [Validators.required, Validators.pattern(/^\+?[0-9]{8,15}$/)]],
    bloodType: ['0'],
    emergencyContactName: [''],
    emergencyContactPhone: ['', [Validators.pattern(/^(\+?[0-9]{8,15})?$/)]],
    address: [''],
    emergencyNotes: ['']
  });

  public allergyForm = this.fb.group({
    substance: ['', Validators.required],
    reaction: ['', Validators.required],
    severity: ['Mild', Validators.required]
  });

  public medicationForm = this.fb.group({
    medicationName: ['', Validators.required],
    dosage: ['', Validators.required],
    frequency: ['', Validators.required],
    startDate: [this.todayIso(), Validators.required],
    endDate: [''],
    notes: ['']
  });

  public testForm = this.fb.group({
    testName: ['', Validators.required],
    testDate: [this.todayIso(), Validators.required],
    result: ['', Validators.required],
    notes: ['']
  });

  public scanForm = this.fb.group({
    scanType: ['', Validators.required],
    scanDate: [this.todayIso(), Validators.required],
    result: ['', Validators.required],
    notes: ['']
  });

  ngOnInit(): void {
    this.loadPatientChart();
  }

  loadPatientChart(): void {
    this.isLoading.set(true);
    const unifiedId = this.user()?.unifiedPatientId || 'SH-2026-004812';

    this.patientService.getPatientByUnifiedId(unifiedId).subscribe({
      next: (res) => {
        this.patient.set(res);
        this.allergies.set(res.allergies || []);
        this.medications.set(res.medications || []);
        this.tests.set(res.recentTests || res.tests || []);
        this.scans.set(res.recentScans || res.scans || []);
        this.isLoading.set(false);
      },
      error: () => {
        this.allergies.set([]);
        this.medications.set([]);
        this.tests.set([]);
        this.scans.set([]);
        this.isLoading.set(false);
      }
    });
  }

  private getPatientId(): number {
    return this.patient()?.patientId ?? (this.patient()?.id ? Number(this.patient()!.id) : 0);
  }

  getUnifiedId(): string {
    return this.patient()?.unifiedPatientId || this.user()?.unifiedPatientId || 'SH-2026-004812';
  }

  getBloodTypeDisplay(): string {
    const formatted = formatBloodType(this.patient()?.bloodType);
    if (formatted) return formatted;
    return this.langService.isRtl() ? 'غير محدد' : 'Not Set';
  }

  getAllergyName(item: AllergyDto): string {
    return item.allergyName || item.substance || '—';
  }

  getAllergySeverity(item: AllergyDto): string {
    return item.notes || item.severity || 'Mild';
  }

  formatSeverityLabel(severity: string): string {
    const normalized = severity.trim().toLowerCase();
    if (!this.langService.isRtl()) {
      return normalized === 'severe' ? 'Severe' : normalized === 'moderate' ? 'Moderate' : normalized === 'mild' ? 'Mild' : severity;
    }
    if (normalized === 'severe') return 'خطيرة';
    if (normalized === 'moderate') return 'متوسطة';
    if (normalized === 'mild') return 'طفيفة';
    return severity;
  }

  copyUnifiedId(): void {
    const id = this.getUnifiedId();
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(id).then(() => {
        this.copiedId.set(true);
        setTimeout(() => this.copiedId.set(false), 1800);
      });
    }
  }

  openEditProfileModal(): void {
    const p = this.patient();
    this.saveError.set('');
    this.profileForm.patchValue({
      fullName: p?.fullName || this.user()?.fullName || '',
      phone: p?.phone || p?.phoneNumber || this.user()?.phoneNumber || '',
      bloodType: String(bloodTypeToEnum(p?.bloodType)),
      emergencyContactName: p?.emergencyContactName || '',
      emergencyContactPhone: p?.emergencyContactPhone || '',
      address: p?.address || '',
      emergencyNotes: p?.emergencyNotes || ''
    });
    this.activeModal.set('profile');
  }

  toggleModal(type: 'allergy' | 'medication' | 'test' | 'scan', open: boolean): void {
    this.saveError.set('');
    if (!open) {
      this.closeModal();
      return;
    }
    if (type === 'allergy') this.allergyForm.reset({ severity: 'Mild' });
    if (type === 'medication') this.medicationForm.reset({ startDate: this.todayIso() });
    if (type === 'test') this.testForm.reset({ testDate: this.todayIso() });
    if (type === 'scan') this.scanForm.reset({ scanDate: this.todayIso() });
    this.activeModal.set(type);
  }

  closeModal(): void {
    this.saveError.set('');
    this.activeModal.set(null);
  }

  onSaveProfileSubmit(): void {
    if (this.profileForm.invalid || this.isSaving()) return;
    const patientId = this.getPatientId();
    if (!patientId) {
      this.saveError.set(this.langService.isRtl() ? 'تعذر تحديد ملف المريض.' : 'Could not resolve patient profile.');
      return;
    }

    const v = this.profileForm.value;
    const current = this.patient();
    const parsedDob = current?.dateOfBirth || '1995-01-01';
    const parsedGender = typeof current?.gender === 'number' ? current.gender : 1;

    this.isSaving.set(true);
    this.saveError.set('');

    const patientReq = this.patientService.updatePatient(patientId, {
      fullName: v.fullName!.trim(),
      phone: v.phone!.trim(),
      dateOfBirth: parsedDob,
      gender: parsedGender,
      address: v.address?.trim() || null,
      emergencyContact: v.emergencyContactName?.trim() || null
    });

    const emergencyReq = this.patientService.updateEmergencyProfile(patientId, {
      bloodType: Number(v.bloodType || 0),
      emergencyContactName: v.emergencyContactName?.trim() || '',
      emergencyContactPhone: v.emergencyContactPhone?.trim() || '',
      emergencyNotes: v.emergencyNotes?.trim() || null
    });

    forkJoin([patientReq, emergencyReq]).subscribe({
      next: ([updatedPatient, updatedEmergency]) => {
        this.patient.update((prev) => ({
          ...(prev || updatedPatient),
          fullName: updatedPatient.fullName,
          phone: updatedPatient.phone,
          phoneNumber: updatedPatient.phone,
          address: updatedPatient.address,
          bloodType: updatedEmergency.bloodType,
          emergencyNotes: updatedEmergency.emergencyNotes,
          emergencyContactName: updatedEmergency.emergencyContactName,
          emergencyContactPhone: updatedEmergency.emergencyContactPhone
        }) as PatientDetailDto);

        this.authService.updateCurrentUserProfile({
          fullName: updatedPatient.fullName,
          phone: updatedPatient.phone,
          phoneNumber: updatedPatient.phone
        });

        this.isSaving.set(false);
        this.closeModal();
        this.toastService.success(
          this.langService.isRtl() ? 'تم تحديث بياناتك الشخصية وبطاقة الطوارئ بنجاح.' : 'Profile & emergency details saved successfully.'
        );
      },
      error: (err) => {
        this.isSaving.set(false);
        this.saveError.set(this.extractErrorMessage(err));
      }
    });
  }

  onAddAllergySubmit(): void {
    if (this.allergyForm.invalid || this.isSaving()) return;
    const patientId = this.getPatientId();
    if (!patientId) {
      this.saveError.set(this.langService.isRtl() ? 'تعذر تحديد ملف المريض.' : 'Could not resolve patient profile.');
      return;
    }

    const val = this.allergyForm.value;
    this.isSaving.set(true);
    this.saveError.set('');

    this.patientService.addAllergy(patientId, {
      allergyName: val.substance!.trim(),
      reaction: val.reaction!.trim(),
      notes: val.severity!
    }).subscribe({
      next: (saved) => {
        this.allergies.update((list) => [saved, ...list]);
        this.isSaving.set(false);
        this.closeModal();
        this.toastService.success(this.langService.isRtl() ? 'تم حفظ الحساسية في سجلك الطبي.' : 'Allergy saved to your chart.');
      },
      error: (err) => {
        this.isSaving.set(false);
        this.saveError.set(this.extractErrorMessage(err));
      }
    });
  }

  deleteAllergy(item: AllergyDto): void {
    const patientId = this.getPatientId();
    const allergyId = item.allergyId ?? (item.id ? Number(item.id) : 0);
    if (!patientId || !allergyId) return;

    this.patientService.deleteAllergy(patientId, allergyId).subscribe({
      next: () => {
        this.allergies.update((list) => list.filter((a) => (a.allergyId ?? a.id) !== (item.allergyId ?? item.id)));
      }
    });
  }

  onAddMedicationSubmit(): void {
    if (this.medicationForm.invalid || this.isSaving()) return;
    const patientId = this.getPatientId();
    if (!patientId) return;

    const val = this.medicationForm.value;
    this.isSaving.set(true);
    this.saveError.set('');

    this.patientService.addMedication(patientId, {
      medicationName: val.medicationName!.trim(),
      dosage: val.dosage!.trim(),
      frequency: val.frequency!.trim(),
      startDate: val.startDate!,
      endDate: val.endDate || null,
      notes: val.notes?.trim() || null
    }).subscribe({
      next: (saved) => {
        this.medications.update((list) => [saved, ...list]);
        this.isSaving.set(false);
        this.closeModal();
        this.toastService.success(this.langService.isRtl() ? 'تمت إضافة الدواء وحفظه بنجاح.' : 'Medication added successfully.');
      },
      error: (err) => {
        this.isSaving.set(false);
        this.saveError.set(this.extractErrorMessage(err));
      }
    });
  }

  deleteMedication(med: MedicationDto): void {
    const patientId = this.getPatientId();
    const medicationId = med.medicationId ?? (med.id ? Number(med.id) : 0);
    if (!patientId || !medicationId) return;

    this.patientService.deleteMedication(patientId, medicationId).subscribe({
      next: () => {
        this.medications.update((list) => list.filter((m) => (m.medicationId ?? m.id) !== (med.medicationId ?? med.id)));
      }
    });
  }

  onAddTestSubmit(): void {
    if (this.testForm.invalid || this.isSaving()) return;
    const patientId = this.getPatientId();
    if (!patientId) return;

    const val = this.testForm.value;
    this.isSaving.set(true);
    this.saveError.set('');

    this.patientService.addLabTest(patientId, {
      testName: val.testName!.trim(),
      testDate: val.testDate!,
      result: val.result!.trim(),
      notes: val.notes?.trim() || null
    }).subscribe({
      next: (saved) => {
        this.tests.update((list) => [saved, ...list]);
        this.isSaving.set(false);
        this.closeModal();
        this.toastService.success(this.langService.isRtl() ? 'تم حفظ نتيجة التحليل بنجاح.' : 'Lab test saved successfully.');
      },
      error: (err) => {
        this.isSaving.set(false);
        this.saveError.set(this.extractErrorMessage(err));
      }
    });
  }

  deleteTest(t: TestDto): void {
    const patientId = this.getPatientId();
    const testId = t.testId ?? (t.id ? Number(t.id) : 0);
    if (!patientId || !testId) return;

    this.patientService.deleteLabTest(patientId, testId).subscribe({
      next: () => {
        this.tests.update((list) => list.filter((x) => (x.testId ?? x.id) !== (t.testId ?? t.id)));
      }
    });
  }

  onAddScanSubmit(): void {
    if (this.scanForm.invalid || this.isSaving()) return;
    const patientId = this.getPatientId();
    if (!patientId) return;

    const val = this.scanForm.value;
    this.isSaving.set(true);
    this.saveError.set('');

    this.patientService.addScan(patientId, {
      scanType: val.scanType!.trim(),
      scanDate: val.scanDate!,
      result: val.result!.trim(),
      notes: val.notes?.trim() || null
    }).subscribe({
      next: (saved) => {
        this.scans.update((list) => [saved, ...list]);
        this.isSaving.set(false);
        this.closeModal();
        this.toastService.success(this.langService.isRtl() ? 'تم حفظ تقرير الأشعة بنجاح.' : 'Imaging scan saved successfully.');
      },
      error: (err) => {
        this.isSaving.set(false);
        this.saveError.set(this.extractErrorMessage(err));
      }
    });
  }

  deleteScan(s: ScanDto): void {
    const patientId = this.getPatientId();
    const scanId = s.scanId ?? (s.id ? Number(s.id) : 0);
    if (!patientId || !scanId) return;

    this.patientService.deleteScan(patientId, scanId).subscribe({
      next: () => {
        this.scans.update((list) => list.filter((x) => (x.scanId ?? x.id) !== (s.scanId ?? s.id)));
      }
    });
  }

  private extractErrorMessage(err: any): string {
    if (err?.error?.errors) {
      const errs = Object.values(err.error.errors).flat().filter(Boolean) as string[];
      if (errs.length > 0) return errs.join(' • ');
    }
    return err?.error?.message || (this.langService.isRtl()
      ? 'تعذر حفظ البيانات. تأكد من صحة الحقول وحاول مرة أخرى.'
      : 'Could not save data. Please verify the fields and try again.');
  }
}
