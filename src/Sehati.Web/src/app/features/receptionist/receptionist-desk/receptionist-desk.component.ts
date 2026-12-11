import { Component, OnInit, inject, signal, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { PatientService } from '../../../core/services/patient.service';
import { AppointmentService } from '../../../core/services/appointment.service';
import { ClinicService } from '../../../core/services/clinic.service';
import { LanguageService } from '../../../core/services/language.service';
import { ToastService } from '../../../core/services/toast.service';
import { PatientDto, CreatePatientDto, bloodTypeToEnum, formatBloodType } from '../../../core/models/patient.models';
import { DailyQueueItemDto, AppointmentStatus } from '../../../core/models/appointment.models';
import { DoctorDto } from '../../../core/models/clinic.models';

@Component({
  selector: 'app-receptionist-desk',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="desk-page" [class.rtl]="langService.isRtl()">
      <!-- Page Header -->
      <div class="page-header">
        <div class="header-titles">
          <div class="title-with-badge">
            <span class="material-symbols-outlined header-icon">desk</span>
            <h1 class="page-title">
              {{ langService.isRtl() ? 'مكتب الاستقبال وإدارة الدخول' : "Reception Desk & Queue Manager" }}
            </h1>
          </div>
          <p class="page-subtitle">
            {{ langService.isRtl()
            ? 'تسجيل المرضى الجدد، استخراج الكود الموحد، وتوزيع أرقام الطابور وغرف الكشف'
            : 'Register new walk-in patients, issue unified IDs, and manage daily check-ins' }}
          </p>
        </div>

        <div class="header-actions">
          <button class="btn btn-primary" (click)="openRegisterModal()">
            <span class="material-symbols-outlined">person_add</span>
            <span>{{ langService.isRtl() ? 'تسجيل مريض جديد (كود موحد)' : 'Register Walk-In Patient' }}</span>
          </button>
        </div>
      </div>

      <!-- Quick Metrics -->
      <div class="metrics-grid">
        <div class="metric-card waiting">
          <span class="material-symbols-outlined metric-icon">schedule</span>
          <div class="metric-info">
            <span class="val">{{ queueStats().waiting }}</span>
            <span class="lbl">{{ langService.isRtl() ? 'في صالة الانتظار' : 'In Waiting Lounge' }}</span>
          </div>
        </div>

        <div class="metric-card active">
          <span class="material-symbols-outlined metric-icon">meeting_room</span>
          <div class="metric-info">
            <span class="val">{{ queueStats().inProgress }}</span>
            <span class="lbl">{{ langService.isRtl() ? 'في غرف الكشف' : 'With Doctors' }}</span>
          </div>
        </div>

        <div class="metric-card done">
          <span class="material-symbols-outlined metric-icon">done_all</span>
          <div class="metric-info">
            <span class="val">{{ queueStats().completed }}</span>
            <span class="lbl">{{ langService.isRtl() ? 'اكتمل كشفهم اليوم' : 'Completed Today' }}</span>
          </div>
        </div>

        <div class="metric-card total">
          <span class="material-symbols-outlined metric-icon">badge</span>
          <div class="metric-info">
            <span class="val">{{ queueStats().total }}</span>
            <span class="lbl">{{ langService.isRtl() ? 'إجمالي الحالات اليوم' : 'Total Check-ins' }}</span>
          </div>
        </div>
      </div>

      <!-- Main Desk Section: Search & Check-in Console -->
      <div class="console-card">
        <div class="search-section">
          <label class="search-label">
            {{ langService.isRtl() ? 'البحث عن مريض (الكود الموحد، الرقم القومي، الهاتف، أو الاسم)' : 'Search Patient (Unified ID, National ID, Phone, or Name)' }}
          </label>
          <div class="search-bar">
            <span class="material-symbols-outlined">search</span>
            <input
              type="text"
              [(ngModel)]="searchQuery"
              (keyup.enter)="searchPatient()"
              [placeholder]="langService.isRtl() ? 'أدخل مثلاً: SH-2026-000101 أو 01012345678 أو الرقم القومي...' : 'Enter e.g. SH-2026-000101, 29805121601234, or name...'"
              />
              <button class="btn btn-secondary" (click)="searchPatient()">
                <span>{{ langService.isRtl() ? 'بحث' : 'Search' }}</span>
              </button>
            </div>
          </div>

          <!-- Selected Patient Quick Card -->
          @if (foundPatient) {
            <div class="patient-found-box">
              <div class="found-header">
                <div class="avatar-col">
                  <span class="material-symbols-outlined">account_circle</span>
                </div>
                <div class="info-col">
                  <div class="found-name-row">
                    <h3>{{ foundPatient.fullName }}</h3>
                    <span class="uid-tag" dir="ltr">{{ foundPatient.unifiedPatientId }}</span>
                    <span class="blood-tag" dir="ltr">{{ formatBlood(foundPatient.bloodType) || (langService.isRtl() ? 'غير محدد' : 'N/A') }}</span>
                  </div>
                  <div class="found-meta-row">
                    @if (foundPatient.nationalId) {
                      <span>{{ langService.isRtl() ? 'الرقم القومي:' : 'National ID:' }} <span dir="ltr">{{ foundPatient.nationalId }}</span></span>
                      <span>•</span>
                    }
                    <span>{{ langService.isRtl() ? 'الهاتف:' : 'Phone:' }} <span dir="ltr">{{ foundPatient.phone || foundPatient.phoneNumber || '—' }}</span></span>
                    @if (foundPatient.dateOfBirth) {
                      <span>•</span>
                      <span>{{ langService.isRtl() ? 'تاريخ الميلاد:' : 'DOB:' }} <span dir="ltr">{{ foundPatient.dateOfBirth }}</span></span>
                    }
                  </div>
                </div>
              </div>
              <!-- Quick Check-in Controller -->
              <div class="checkin-controller">
                <div class="ctrl-field">
                  <label>{{ langService.isRtl() ? 'اختر الطبيب المعالج:' : 'Assign to Doctor:' }}</label>
                  <select [(ngModel)]="assignedDoctorId" class="form-control">
                    @for (doc of doctorsList; track doc.doctorId || doc.id || $index) {
                      <option [value]="doc.doctorId ?? doc.id">
                        {{ doc.fullName }} ({{ doc.specialty }})
                      </option>
                    }
                  </select>
                </div>
                <button class="btn btn-primary checkin-btn" (click)="checkInPatient()">
                  <span class="material-symbols-outlined">how_to_reg</span>
                  <span>{{ langService.isRtl() ? 'تسجيل دخول وتخصيص رقم طابور' : 'Check-In & Assign Queue Token' }}</span>
                </button>
              </div>
            </div>
          }
        </div>

        <!-- Today's Queue Management Table -->
        <div class="queue-table-card">
          <div class="table-card-header">
            <div class="title-col">
              <span class="material-symbols-outlined">reorder</span>
              <h3>{{ langService.isRtl() ? 'طابور المرضى الحالي بالعيادة' : "Live Clinic Waiting Queue" }}</h3>
            </div>
            <button class="btn btn-secondary btn-sm" (click)="loadQueue()">
              <span class="material-symbols-outlined">sync</span>
              <span>{{ langService.isRtl() ? 'تحديث' : 'Refresh' }}</span>
            </button>
          </div>

          <div class="table-container">
            <table class="styled-table">
              <thead>
                <tr>
                  <th>{{ langService.isRtl() ? 'رقم الكشف' : 'Queue #' }}</th>
                  <th>{{ langService.isRtl() ? 'اسم المريض' : 'Patient Name' }}</th>
                  <th>{{ langService.isRtl() ? 'الكود الموحد' : 'Unified ID' }}</th>
                  <th>{{ langService.isRtl() ? 'الطبيب المعالج' : 'Doctor' }}</th>
                  <th>{{ langService.isRtl() ? 'وقت الدخول' : 'Time' }}</th>
                  <th>{{ langService.isRtl() ? 'الحالة' : 'Status' }}</th>
                  <th class="actions-header">{{ langService.isRtl() ? 'إجراءات' : 'Actions' }}</th>
                </tr>
              </thead>
              <tbody>
                @for (item of todayQueue(); track item.appointmentId; let idx = $index) {
                  <tr>
                    <td>
                      <span class="queue-token-pill">#{{ item.queueNumber || (idx + 1) }}</span>
                    </td>
                    <td class="font-bold">{{ item.patientName }}</td>
                    <td>
                      <span class="uid-code">{{ item.unifiedPatientId }}</span>
                    </td>
                    <td>{{ item.doctorName }}</td>
                    <td>{{ item.appointmentTime }}</td>
                    <td>
                      <span class="status-badge" [ngClass]="item.status.toLowerCase()">
                        {{ getStatusLabel(item.status) }}
                      </span>
                    </td>
                    <td class="actions-cell">
                      @if (item.status === 'Pending') {
                        <button
                          type="button"
                          class="icon-action-btn"
                          [disabled]="updatingId() === item.appointmentId"
                          [title]="langService.isRtl() ? 'استدعاء المريض' : 'Call Patient'"
                          (click)="callPatient(item)"
                          >
                          <span class="material-symbols-outlined">campaign</span>
                        </button>
                      }
                      @if (item.status !== 'Completed') {
                        <button
                          type="button"
                          class="icon-action-btn complete"
                          [disabled]="updatingId() === item.appointmentId"
                          [title]="langService.isRtl() ? 'تحديد كمكتمل' : 'Mark Completed'"
                          (click)="completePatient(item)"
                          >
                          <span class="material-symbols-outlined">check_circle</span>
                        </button>
                      }
                    </td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="7" class="empty-queue-cell">
                      {{ langService.isRtl() ? 'لا توجد حجوزات مسجلة في طابور اليوم حتى الآن.' : 'No appointments checked in for today yet.' }}
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>

        <!-- Quick Register Modal -->
        @if (showRegisterModal) {
          <div class="modal-backdrop" (click)="showRegisterModal = false">
            <div class="modal-dialog" (click)="$event.stopPropagation()">
              <div class="modal-header">
                <div class="modal-title-with-icon">
                  <span class="material-symbols-outlined">badge</span>
                  <h3>{{ langService.isRtl() ? 'تسجيل مريض جديد وإصدار كود صحتي الموحد' : 'New Patient Registration (Unified Health ID)' }}</h3>
                </div>
                <button class="close-btn" (click)="showRegisterModal = false">
                  <span class="material-symbols-outlined">close</span>
                </button>
              </div>
              <div class="modal-body">
                <div class="form-grid-2">
                  <div class="form-group">
                    <label class="required">{{ langService.isRtl() ? 'الاسم رباعي' : 'Full Name' }}</label>
                    <input type="text" class="form-control" [(ngModel)]="newReg.fullName" placeholder="Ahmed Mahmoud Hassan" />
                  </div>
                  <div class="form-group">
                    <label class="required">{{ langService.isRtl() ? 'الرقم القومي (14 رقم)' : 'National ID (14 digits)' }}</label>
                    <input type="text" dir="ltr" class="form-control" maxlength="14" [(ngModel)]="newReg.nationalId" placeholder="29805121601234" />
                  </div>
                </div>
                <div class="form-grid-2">
                  <div class="form-group">
                    <label class="required">{{ langService.isRtl() ? 'رقم الهاتف المحمول' : 'Phone Number' }}</label>
                    <input type="tel" dir="ltr" class="form-control" [(ngModel)]="newReg.phoneNumber" placeholder="01012345678" />
                  </div>
                  <div class="form-group">
                    <label>{{ langService.isRtl() ? 'البريد الإلكتروني (اختياري)' : 'Email Address' }}</label>
                    <input type="email" dir="ltr" class="form-control" [(ngModel)]="newReg.email" placeholder="patient@example.com" />
                  </div>
                </div>
                <div class="form-grid-3">
                  <div class="form-group">
                    <label class="required">{{ langService.isRtl() ? 'تاريخ الميلاد' : 'Date of Birth' }}</label>
                    <input type="date" dir="ltr" class="form-control" [(ngModel)]="newReg.dateOfBirth" />
                  </div>
                  <div class="form-group">
                    <label class="required">{{ langService.isRtl() ? 'النوع' : 'Gender' }}</label>
                    <select class="form-control" [(ngModel)]="newReg.gender">
                      <option [value]="1">{{ langService.isRtl() ? 'ذكر' : 'Male' }}</option>
                      <option [value]="2">{{ langService.isRtl() ? 'أنثى' : 'Female' }}</option>
                    </select>
                  </div>
                  <div class="form-group">
                    <label>{{ langService.isRtl() ? 'فصيلة الدم' : 'Blood Type' }}</label>
                    <select class="form-control" dir="ltr" [(ngModel)]="newReg.bloodType">
                      <option value="A+">A+</option>
                      <option value="A-">A-</option>
                      <option value="B+">B+</option>
                      <option value="B-">B-</option>
                      <option value="AB+">AB+</option>
                      <option value="AB-">AB-</option>
                      <option value="O+">O+</option>
                      <option value="O-">O-</option>
                    </select>
                  </div>
                </div>
                <div class="form-grid-2">
                  <div class="form-group">
                    <label>{{ langService.isRtl() ? 'اسم جهة اتصال الطوارئ' : 'Emergency Contact Name' }}</label>
                    <input type="text" class="form-control" [(ngModel)]="newReg.emergencyContactName" placeholder="Nadia Hassan" />
                  </div>
                  <div class="form-group">
                    <label>{{ langService.isRtl() ? 'هاتف جهة اتصال الطوارئ' : 'Emergency Contact Phone' }}</label>
                    <input type="tel" dir="ltr" class="form-control" [(ngModel)]="newReg.emergencyContactPhone" placeholder="01098765432" />
                  </div>
                </div>
              </div>
              <div class="modal-footer">
                <button class="btn btn-secondary" (click)="showRegisterModal = false">
                  <span>{{ langService.isRtl() ? 'إلغاء' : 'Cancel' }}</span>
                </button>
                <button class="btn btn-primary" (click)="submitRegister()" [disabled]="isSaving()">
                  <span class="material-symbols-outlined">badge</span>
                  <span>{{ isSaving()
                    ? (langService.isRtl() ? 'جاري الإصدار...' : 'Issuing Unified ID...')
                  : (langService.isRtl() ? 'إصدار الكود الطبي والتسجيل' : 'Generate ID & Save') }}</span>
                </button>
              </div>
            </div>
          </div>
        }
      </div>
    `,
  changeDetection: ChangeDetectionStrategy.Eager,
  styles: [`
    .desk-page {
      display: flex;
      flex-direction: column;
      gap: 1.5rem;
    }

    .page-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      flex-wrap: wrap;
      gap: 1rem;
    }

    .title-with-badge {
      display: flex;
      align-items: center;
      gap: 0.75rem;

      .header-icon {
        font-size: 2rem;
        color: var(--color-primary-deep);
      }

      .page-title {
        font-size: 1.6rem;
        font-weight: 800;
        color: var(--color-text-main);
        margin: 0;
      }
    }

    .page-subtitle {
      color: var(--color-text-muted);
      margin-top: 0.35rem;
      font-size: 0.95rem;
    }

    /* Metrics Grid */
    .metrics-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
      gap: 1rem;
    }

    .metric-card {
      background: var(--color-surface-card);
      border-radius: var(--radius-card);
      padding: 1.25rem;
      display: flex;
      align-items: center;
      gap: 1rem;
      border: 1px solid var(--color-border-subtle);
      box-shadow: var(--shadow-sm);

      .metric-icon {
        font-size: 2rem;
        padding: 0.65rem;
        border-radius: var(--radius-md);
      }

      .metric-info {
        display: flex;
        flex-direction: column;
      }

      .val {
        font-size: 1.6rem;
        font-weight: 800;
        color: var(--color-text-main);
        line-height: 1.2;
      }

      .lbl {
        font-size: 0.85rem;
        font-weight: 600;
        color: var(--color-text-muted);
      }

      &.waiting .metric-icon {
        background: rgba(245, 158, 11, 0.12);
        color: #d97706;
      }

      &.active .metric-icon {
        background: rgba(8, 131, 149, 0.12);
        color: var(--color-primary-ocean);
      }

      &.done .metric-icon {
        background: rgba(16, 185, 129, 0.12);
        color: #059669;
      }

      &.total .metric-icon {
        background: rgba(10, 77, 104, 0.1);
        color: var(--color-primary-deep);
      }
    }

    /* Console Card */
    .console-card {
      background: var(--color-surface-card);
      border-radius: var(--radius-card);
      padding: 1.5rem;
      border: 1px solid var(--color-border-subtle);
      box-shadow: var(--shadow-sm);
      display: flex;
      flex-direction: column;
      gap: 1.25rem;
    }

    .search-section {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;

      .search-label {
        font-size: 0.9rem;
        font-weight: 700;
        color: var(--color-text-main);
      }

      .search-bar {
        display: flex;
        align-items: center;
        gap: 0.65rem;
        background: var(--color-bg-app);
        border: 1px solid var(--color-border-subtle);
        border-radius: var(--radius-md);
        padding: 0.4rem 0.75rem;

        span { color: var(--color-text-muted); }

        input {
          flex: 1;
          min-width: 0;
          width: 100%;
          border: none;
          background: none;
          font-size: 1rem;
          color: var(--color-text-main);
          &:focus { outline: none; }
        }
      }
    }

    /* Found Patient Box */
    .patient-found-box {
      background: rgba(8, 131, 149, 0.04);
      border: 1px solid rgba(8, 131, 149, 0.2);
      border-radius: var(--radius-md);
      padding: 1.25rem;
      display: flex;
      flex-direction: column;
      gap: 1rem;

      .found-header {
        display: flex;
        align-items: center;
        gap: 1rem;

        .avatar-col span {
          font-size: 3rem;
          color: var(--color-primary-ocean);
        }

        .info-col {
          display: flex;
          flex-direction: column;
          gap: 0.25rem;

          .found-name-row {
            display: flex;
            align-items: center;
            gap: 0.75rem;
            flex-wrap: wrap;

            h3 { margin: 0; font-size: 1.2rem; font-weight: 800; }

            .uid-tag {
              font-family: monospace;
              font-weight: 800;
              background: var(--color-primary-deep);
              color: #fff;
              padding: 0.2rem 0.6rem;
              border-radius: var(--radius-sm);
              font-size: 0.8rem;
            }

            .blood-tag {
              background: rgba(239, 68, 68, 0.15);
              color: #b91c1c;
              font-weight: 800;
              padding: 0.2rem 0.5rem;
              border-radius: var(--radius-full);
              font-size: 0.8rem;
            }
          }

          .found-meta-row {
            display: flex;
            gap: 0.65rem;
            color: var(--color-text-muted);
            font-size: 0.85rem;
          }
        }
      }

      .checkin-controller {
        display: flex;
        align-items: flex-end;
        gap: 1rem;
        border-top: 1px solid rgba(8, 131, 149, 0.15);
        padding-top: 1rem;
        flex-wrap: wrap;

        .ctrl-field {
          display: flex;
          flex-direction: column;
          gap: 0.35rem;
          flex: 1;
          min-width: min(100%, 250px);

          label {
            font-size: 0.8rem;
            font-weight: 700;
            color: var(--color-text-muted);
          }

          select {
            padding: 0.6rem 0.75rem;
            border-radius: var(--radius-md);
            border: 1px solid var(--color-border-subtle);
            background: var(--color-surface-card);
            color: var(--color-text-main);
            font-size: 0.95rem;
          }
        }

        .checkin-btn {
          height: 44px;
        }
      }
    }

    /* Queue Table Card */
    .queue-table-card {
      background: var(--color-surface-card);
      border-radius: var(--radius-card);
      border: 1px solid var(--color-border-subtle);
      box-shadow: var(--shadow-sm);
      overflow: hidden;

      .table-card-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        flex-wrap: wrap;
        gap: 0.75rem;
        padding: 1.25rem 1.5rem;
        border-bottom: 1px solid var(--color-border-subtle);

        .title-col {
          display: flex;
          align-items: center;
          gap: 0.5rem;

          span { color: var(--color-primary-deep); font-size: 1.5rem; }
          h3 { margin: 0; font-size: 1.15rem; font-weight: 800; color: var(--color-text-main); }
        }
      }
    }

    .table-container {
      overflow-x: auto;
    }

    .styled-table {
      width: 100%;
      border-collapse: collapse;
      text-align: left;

      th {
        background: var(--color-bg-app);
        padding: 0.85rem 1.25rem;
        font-size: 0.8rem;
        font-weight: 700;
        color: var(--color-text-muted);
        text-transform: uppercase;
        letter-spacing: 0.05em;
        border-bottom: 1px solid var(--color-border-subtle);
      }

      td {
        padding: 1rem 1.25rem;
        border-bottom: 1px solid var(--color-border-subtle);
        font-size: 0.9rem;
        color: var(--color-text-main);
      }

      tr:last-child td {
        border-bottom: none;
      }

      .queue-token-pill {
        display: inline-block;
        font-weight: 900;
        background: rgba(10, 77, 104, 0.08);
        color: var(--color-primary-deep);
        padding: 0.25rem 0.65rem;
        border-radius: var(--radius-md);
      }

      .uid-code {
        font-family: monospace;
        font-weight: 700;
        color: var(--color-primary-ocean);
      }

      .status-badge {
        display: inline-block;
        padding: 0.25rem 0.65rem;
        border-radius: var(--radius-full);
        font-size: 0.75rem;
        font-weight: 700;

        &.pending {
          background: rgba(245, 158, 11, 0.12);
          color: #d97706;
        }

        &.confirmed {
          background: rgba(8, 131, 149, 0.15);
          color: var(--color-primary-deep);
        }

        &.completed {
          background: rgba(16, 185, 129, 0.12);
          color: #059669;
        }
      }

      .actions-cell {
        display: flex;
        gap: 0.5rem;

        .icon-action-btn {
          width: 32px;
          height: 32px;
          border-radius: var(--radius-md);
          display: flex;
          align-items: center;
          justify-content: center;
          border: 1px solid var(--color-border-subtle);
          background: var(--color-surface-card);
          color: var(--color-text-muted);
          cursor: pointer;

          &:hover {
            color: var(--color-primary-ocean);
            border-color: var(--color-primary-ocean);
          }

          &.complete:hover {
            color: #059669;
            border-color: #059669;
          }

          &:disabled {
            opacity: 0.5;
            cursor: not-allowed;
          }
        }
      }

      .empty-queue-cell {
        text-align: center;
        padding: 2.25rem 1rem;
        color: var(--color-text-muted);
        font-weight: 600;
      }
    }

    /* Modal */
    .modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(10, 77, 104, 0.5);
      backdrop-filter: blur(4px);
      z-index: 1050;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 1.5rem;
    }

    .modal-dialog {
      background: var(--color-surface-card);
      border-radius: var(--radius-card);
      width: 100%;
      max-width: 650px;
      box-shadow: var(--shadow-lg);
      display: flex;
      flex-direction: column;
      overflow: hidden;
      border: 1px solid var(--color-border-subtle);

      .modal-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 1.25rem 1.5rem;
        border-bottom: 1px solid var(--color-border-subtle);

        .modal-title-with-icon {
          display: flex;
          align-items: center;
          gap: 0.6rem;
          span { color: var(--color-primary-deep); font-size: 1.5rem; }
          h3 { margin: 0; font-size: 1.15rem; font-weight: 800; color: var(--color-text-main); }
        }

        .close-btn {
          background: none;
          border: none;
          color: var(--color-text-muted);
          cursor: pointer;
        }
      }

      .modal-body {
        padding: 1.5rem;
        display: flex;
        flex-direction: column;
        gap: 1rem;
        max-height: 75vh;
        overflow-y: auto;
      }

      .modal-footer {
        display: flex;
        justify-content: flex-end;
        gap: 0.75rem;
        padding: 1rem 1.5rem;
        border-top: 1px solid var(--color-border-subtle);
        background: var(--color-bg-app);
      }
    }

    .form-grid-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 1rem;
    }

    .form-grid-3 {
      display: grid;
      grid-template-columns: 1fr 1fr 1fr;
      gap: 1rem;
    }

    @media (max-width: 640px) {
      .form-grid-2,
      .form-grid-3 {
        grid-template-columns: 1fr;
      }

      .found-header {
        flex-wrap: wrap;
      }

      .checkin-controller .checkin-btn {
        width: 100%;
      }
    }

    /* RTL */
    .desk-page.rtl {
      direction: rtl;

      .styled-table {
        text-align: right;
      }
    }
  `]
})
export class ReceptionistDeskComponent implements OnInit {
  private patientService = inject(PatientService);
  private appointmentService = inject(AppointmentService);
  private clinicService = inject(ClinicService);
  public langService = inject(LanguageService);
  private toastService = inject(ToastService);

  public searchQuery = '';
  public foundPatient: PatientDto | null = null;
  public assignedDoctorId = '1';

  public showRegisterModal = false;
  public isSaving = signal<boolean>(false);
  public isCheckingIn = signal<boolean>(false);
  public updatingId = signal<string | null>(null);

  public doctorsList: DoctorDto[] = [
    {
      id: '1',
      userId: '2',
      fullName: 'Dr. Karim El-Shazly',
      phoneNumber: '01011112222',
      specialty: 'Internal Medicine & Cardiology',
      licenseNumber: 'MD-89102-EG',
      affiliatedClinicsCount: 1
    },
    {
      id: '2',
      userId: '3',
      fullName: 'Dr. Nadia Mansour',
      phoneNumber: '01033334444',
      specialty: 'Pediatrics',
      licenseNumber: 'MD-67210-EG',
      affiliatedClinicsCount: 1
    }
  ];

  public todayQueue = signal<DailyQueueItemDto[]>([]);

  public queueStats = computed(() => {
    const list = this.todayQueue();
    return {
      waiting: list.filter(i => i.status === 'Pending').length,
      inProgress: list.filter(i => i.status === 'Confirmed').length,
      completed: list.filter(i => i.status === 'Completed').length,
      total: list.length
    };
  });

  public newReg: CreatePatientDto = {
    fullName: '',
    nationalId: '',
    phoneNumber: '',
    email: '',
    dateOfBirth: '1995-05-15',
    gender: 1,
    bloodType: 'A+',
    emergencyContactName: '',
    emergencyContactPhone: ''
  };

  ngOnInit(): void {
    this.loadQueue();
    this.loadDoctors();
  }

  loadQueue(): void {
    const today = new Date().toISOString().split('T')[0];
    this.appointmentService.getDailyQueue('1', today).subscribe({
      next: data => {
        this.todayQueue.set(data ?? []);
      },
      error: () => {
        this.todayQueue.set([]);
        this.toastService.error(
          this.langService.isRtl()
            ? 'تعذر تحميل طابور العيادة من الخادم.'
            : 'Could not load clinic queue from server.'
        );
      }
    });
  }

  getStatusLabel(status: AppointmentStatus): string {
    const isAr = this.langService.isRtl();
    switch (status) {
      case 'Pending':
        return isAr ? 'في الانتظار' : 'Waiting';
      case 'Confirmed':
        return isAr ? 'قيد الكشف' : 'In Consultation';
      case 'Completed':
        return isAr ? 'مكتمل' : 'Completed';
      case 'Cancelled':
        return isAr ? 'ملغي' : 'Cancelled';
      case 'NoShow':
        return isAr ? 'لم يحضر' : 'No Show';
      default:
        return status;
    }
  }

  loadDoctors(): void {
    this.clinicService.getDoctors().subscribe({
      next: docs => {
        if (docs && docs.length > 0) {
          this.doctorsList = docs;
          this.assignedDoctorId = String(docs[0].doctorId ?? docs[0].id ?? '1');
        }
      }
    });
  }

  formatBlood(value?: string | number | null): string {
    return formatBloodType(value);
  }

  searchPatient(): void {
    const q = this.searchQuery.trim();
    if (!q) return;

    this.patientService.searchPatients(q).subscribe({
      next: results => {
        if (results && results.length > 0) {
          this.foundPatient = results[0];
        } else {
          this.foundPatient = null;
          this.toastService.warning(
            this.langService.isRtl()
              ? `لم يتم العثور على مريض مطابق للبحث: ${q}`
              : `No patient matched search query: ${q}`
          );
        }
      },
      error: () => {
        this.foundPatient = null;
        this.toastService.error(
          this.langService.isRtl()
            ? 'تعذر البحث عن المريض الآن. تأكد من الاتصال وحاول مرة أخرى.'
            : 'Failed to search patients on server.'
        );
      }
    });
  }

  private computeNextAvailableSlot(doctorId: number): { startTime: string; endTime: string } {
    const occupiedStarts = new Set<number>();
    for (const item of this.todayQueue()) {
      if (Number(item.doctorId) !== doctorId || !item.startTime) continue;
      const [hStr, mStr] = item.startTime.split(':');
      const hh = Number(hStr);
      const mm = Number(mStr || '0');
      if (!Number.isNaN(hh)) {
        occupiedStarts.add(hh * 60 + mm);
      }
    }

    let slotMinutes = 9 * 60;
    while (occupiedStarts.has(slotMinutes) && slotMinutes < 22 * 60) {
      slotMinutes += 30;
    }

    const toTimeOnly = (mins: number) => {
      const h = Math.floor(mins / 60);
      const m = mins % 60;
      return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00`;
    };

    return {
      startTime: toTimeOnly(slotMinutes),
      endTime: toTimeOnly(slotMinutes + 30)
    };
  }

  checkInPatient(): void {
    if (!this.foundPatient || this.isCheckingIn()) return;

    const patientId = Number(this.foundPatient.patientId ?? this.foundPatient.id);
    const doctorId = Number(this.assignedDoctorId || '1');
    const clinicId = 1;
    const today = new Date().toISOString().split('T')[0];

    if (!patientId || !doctorId) {
      this.toastService.warning(
        this.langService.isRtl() ? 'يرجى تحديد المريض والطبيب المعالج.' : 'Please select a patient and doctor.'
      );
      return;
    }

    const { startTime, endTime } = this.computeNextAvailableSlot(doctorId);
    this.isCheckingIn.set(true);

    this.appointmentService.createAppointment({
      patientId,
      doctorId,
      clinicId,
      appointmentDate: today,
      startTime,
      endTime,
      notes: 'Reception desk check-in'
    }).subscribe({
      next: () => {
        this.isCheckingIn.set(false);
        this.loadQueue();
        const checkedInName = this.foundPatient?.fullName || '';
        this.foundPatient = null;
        this.searchQuery = '';
        this.toastService.success(
          this.langService.isRtl()
            ? `تم تسجيل دخول ${checkedInName} وإضافته لطابور اليوم بنجاح.`
            : `${checkedInName} checked in and added to today's queue.`
        );
      },
      error: (err) => {
        this.isCheckingIn.set(false);
        const detail = err?.error?.detail || err?.error?.title;
        this.toastService.error(
          detail ||
          (this.langService.isRtl()
            ? 'تعذر تسجيل المريض في طابور اليوم. تأكد من عدم وجود تعارض في المواعيد.'
            : 'Could not check patient into today’s queue.')
        );
      }
    });
  }

  private updateQueueStatus(item: DailyQueueItemDto, status: AppointmentStatus, onSuccess: () => void): void {
    if (this.updatingId() === item.appointmentId) return;
    this.updatingId.set(item.appointmentId);

    this.appointmentService.updateStatus(item.appointmentId, status).subscribe({
      next: () => {
        this.updatingId.set(null);
        this.todayQueue.update(list =>
          list.map(q => (q.appointmentId === item.appointmentId ? { ...q, status } : q))
        );
        onSuccess();
      },
      error: () => {
        this.updatingId.set(null);
        this.toastService.error(
          this.langService.isRtl()
            ? 'تعذر تحديث حالة الموعد على الخادم.'
            : 'Failed to update appointment status on server.'
        );
      }
    });
  }

  callPatient(item: DailyQueueItemDto): void {
    this.updateQueueStatus(item, 'Confirmed', () => {
      this.toastService.info(
        this.langService.isRtl()
          ? `تم استدعاء المريض #${item.queueNumber} (${item.patientName}) لغرفة الكشف.`
          : `Calling Patient #${item.queueNumber} (${item.patientName}) to consultation room.`
      );
    });
  }

  completePatient(item: DailyQueueItemDto): void {
    this.updateQueueStatus(item, 'Completed', () => {
      this.toastService.success(
        this.langService.isRtl()
          ? `تم تحديد كشف المريض #${item.queueNumber} (${item.patientName}) كمكتمل.`
          : `Marked Patient #${item.queueNumber} (${item.patientName}) as completed.`
      );
    });
  }

  openRegisterModal(): void {
    this.newReg = {
      fullName: '',
      nationalId: '',
      phoneNumber: '',
      email: '',
      dateOfBirth: '1995-05-15',
      gender: 1,
      bloodType: 'A+',
      emergencyContactName: '',
      emergencyContactPhone: ''
    };
    this.showRegisterModal = true;
  }

  submitRegister(): void {
    if (!this.newReg.fullName || !this.newReg.nationalId || !this.newReg.phoneNumber) {
      this.toastService.warning(
        this.langService.isRtl() ? 'يرجى استكمال البيانات الإلزامية المطلوبة' : 'Please complete all required fields.'
      );
      return;
    }

    this.isSaving.set(true);

    const payload: any = {
      fullName: this.newReg.fullName.trim(),
      phone: (this.newReg.phoneNumber || '').trim(),
      email: this.newReg.email?.trim() || null,
      dateOfBirth: this.newReg.dateOfBirth,
      gender: Number(this.newReg.gender || 1),
      bloodType: bloodTypeToEnum(this.newReg.bloodType),
      emergencyContact: this.newReg.emergencyContactName?.trim() || null
    };

    this.patientService.createPatient(payload).subscribe({
      next: created => {
        this.isSaving.set(false);
        this.showRegisterModal = false;
        this.foundPatient = created;
        this.toastService.success(
          this.langService.isRtl()
            ? `تم تسجيل المريض بنجاح وتم توليد الكود الطبي الموحد: ${created.unifiedPatientId}`
            : `Patient registered successfully! Generated Unified Health ID: ${created.unifiedPatientId}`
        );
      },
      error: (err) => {
        this.isSaving.set(false);
        const detail = err?.error?.detail || err?.error?.title;
        this.toastService.error(
          detail ||
          (this.langService.isRtl()
            ? 'تعذر تسجيل المريض الجديد على الخادم. تحقق من البيانات وحاول مرة أخرى.'
            : 'Could not register new patient on server. Please check inputs and retry.')
        );
      }
    });
  }
}

