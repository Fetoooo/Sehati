import { Component, OnInit, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AppointmentService } from '../../core/services/appointment.service';
import { ClinicService } from '../../core/services/clinic.service';
import { AuthService } from '../../core/services/auth.service';
import { LanguageService } from '../../core/services/language.service';
import { AppointmentDto, AppointmentStatus } from '../../core/models/appointment.models';
import { ClinicDto, DoctorDto } from '../../core/models/clinic.models';

@Component({
  selector: 'app-appointments',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="appointments-page" [class.rtl]="langService.isRtl()">
      <!-- Page Header -->
      <header class="page-header">
        <div class="header-titles">
          <h1 class="page-title">{{ langService.isRtl() ? 'المواعيد والحجوزات' : 'Appointments & Consultations' }}</h1>
          <p class="page-subtitle">
            {{ langService.isRtl()
            ? 'جدولة المواعيد مع الأطباء الاستشاريين ومتابعة دورك اللحظي في طابور العيادة.'
            : 'Book consultations with specialist doctors and track your real-time clinic queue status.' }}
          </p>
        </div>
        <button class="medic-btn btn-primary" (click)="openBookModal()">
          <span class="material-symbols-outlined">add_circle</span>
          <span>{{ langService.isRtl() ? 'حجز موعد كشف جديد' : 'Book New Appointment' }}</span>
        </button>
      </header>

      @if (errorMessage()) {
        <div class="medic-alert alert-error" role="alert">{{ errorMessage() }}</div>
      }
      @if (successMessage()) {
        <div class="medic-alert alert-success" role="status">{{ successMessage() }}</div>
      }

      <!-- Status Filter Tabs -->
      <div class="filter-tabs">
        <button
          class="filter-btn"
          [class.active]="filterStatus() === 'All'"
          (click)="filterStatus.set('All')"
          >
          {{ langService.isRtl() ? 'الكل' : 'All' }} ({{ appointments().length }})
        </button>
        <button
          class="filter-btn"
          [class.active]="filterStatus() === 'Confirmed'"
          (click)="filterStatus.set('Confirmed')"
          >
          {{ langService.isRtl() ? 'المؤكدة' : 'Confirmed' }}
        </button>
        <button
          class="filter-btn"
          [class.active]="filterStatus() === 'Pending'"
          (click)="filterStatus.set('Pending')"
          >
          {{ langService.isRtl() ? 'قيد التأكيد' : 'Pending' }}
        </button>
        <button
          class="filter-btn"
          [class.active]="filterStatus() === 'Completed'"
          (click)="filterStatus.set('Completed')"
          >
          {{ langService.isRtl() ? 'المكتملة' : 'Completed' }}
        </button>
      </div>

      <!-- Appointments List Grid -->
      <div class="appointments-grid">
        @for (apt of filteredAppointments(); track apt) {
          <div class="medic-card appointment-card">
            <div class="card-head">
              <div class="doctor-meta">
                <span class="material-symbols-outlined doc-icon">stethoscope</span>
                <div>
                  <h3 class="doc-name">{{ apt.doctorName }}</h3>
                  <span class="doc-spec">{{ apt.specialty || (langService.isRtl() ? 'استشاري متخصص' : 'Specialist') }}</span>
                </div>
              </div>
              <span class="medic-badge" [ngClass]="getStatusBadgeClass(apt.status)">
                {{ apt.status }}
              </span>
            </div>
            <div class="card-body">
              <div class="clinic-location">
                <span class="material-symbols-outlined">domain</span>
                <span>{{ apt.clinicName }}</span>
              </div>
              <div class="date-time-box">
                <div class="dt-item">
                  <span class="material-symbols-outlined">calendar_today</span>
                  <span>{{ apt.appointmentDateTime | date:'fullDate' }}</span>
                </div>
                <div class="dt-item">
                  <span class="material-symbols-outlined">schedule</span>
                  <span>{{ apt.appointmentDateTime | date:'shortTime' }}</span>
                </div>
              </div>
              <!-- Queue Number Pill -->
              @if (apt.queueNumber) {
                <div class="queue-number-box">
                  <span class="q-label">{{ langService.isRtl() ? 'رقم الدور بالطابور:' : 'Queue Number:' }}</span>
                  <span class="q-num">#{{ apt.queueNumber }}</span>
                </div>
              }
            </div>
            @if (apt.status === 'Confirmed' || apt.status === 'Pending') {
              <div class="card-footer">
                <button class="medic-btn btn-outline btn-sm" (click)="cancelAppointment(apt.id)">
                  <span class="material-symbols-outlined">cancel</span>
                  <span>{{ langService.isRtl() ? 'إلغاء الموعد' : 'Cancel' }}</span>
                </button>
              </div>
            }
          </div>
        }
      </div>

      <!-- Empty State -->
      @if (filteredAppointments().length === 0) {
        <div class="empty-state">
          <span class="material-symbols-outlined empty-icon">calendar_month</span>
          <p>{{ langService.isRtl() ? 'لا توجد مواعيد في هذا التصنيف.' : 'No appointments found in this view.' }}</p>
        </div>
      }

      <!-- Book Appointment Modal -->
      @if (showBookModal) {
        <div class="modal-backdrop">
          <div class="medic-card modal-dialog">
            <div class="modal-header">
              <h3>{{ langService.isRtl() ? 'حجز موعد كشف طبي جديد' : 'Book Specialist Consultation' }}</h3>
              <button class="close-btn" (click)="closeBookModal()">&times;</button>
            </div>
            <form [formGroup]="bookForm" (ngSubmit)="onBookSubmit()">
              <div class="medic-form-group">
                <label class="medic-label">{{ langService.isRtl() ? 'اختر الطبيب المعالج' : 'Select Doctor' }} <span class="req">*</span></label>
                <select class="medic-select" formControlName="doctorId">
                  <option value="">{{ langService.isRtl() ? 'اختر الطبيب' : 'Select a doctor' }}</option>
                  @for (doctor of doctors(); track doctor.id) {
                    <option [value]="doctor.id">{{ doctor.fullName }} ({{ doctor.specialty }})</option>
                  }
                </select>
              </div>
              <div class="medic-form-group">
                <label class="medic-label">{{ langService.isRtl() ? 'العيادة / المركز الطبي' : 'Clinic' }} <span class="req">*</span></label>
                <select class="medic-select" formControlName="clinicId">
                  <option value="">{{ langService.isRtl() ? 'اختر العيادة' : 'Select a clinic' }}</option>
                  @for (clinic of clinics(); track clinic.id) {
                    <option [value]="clinic.id">{{ clinic.name }}</option>
                  }
                </select>
              </div>
              <div class="medic-form-group">
                <label class="medic-label">{{ langService.isRtl() ? 'تاريخ ووقت الموعد' : 'Appointment Date & Time' }} <span class="req">*</span></label>
                <input type="datetime-local" class="medic-input" formControlName="appointmentDateTime" />
              </div>
              <div class="medic-form-group">
                <label class="medic-label">{{ langService.isRtl() ? 'نوع الكشف' : 'Consultation Type' }}</label>
                <select class="medic-select" formControlName="type">
                  <option value="FirstVisit">{{ langService.isRtl() ? 'كشف أول' : 'First Visit' }}</option>
                  <option value="FollowUp">{{ langService.isRtl() ? 'استشارة ومتابعة' : 'Follow-up' }}</option>
                  <option value="Urgent">{{ langService.isRtl() ? 'عاجل' : 'Urgent' }}</option>
                </select>
              </div>
              <div class="medic-form-group">
                <label class="medic-label">{{ langService.isRtl() ? 'ملاحظات / الشكوى المبدئية' : 'Chief Complaint / Notes' }}</label>
                <textarea class="medic-input" formControlName="notes" rows="2" placeholder="e.g. Routine checkup or chest discomfort"></textarea>
              </div>
              <div class="modal-actions">
                <button type="button" class="medic-btn btn-outline" (click)="closeBookModal()">
                  {{ langService.isRtl() ? 'إلغاء' : 'Cancel' }}
                </button>
                <button type="submit" class="medic-btn btn-primary" [disabled]="bookForm.invalid || saving()">
                  {{ saving() ? (langService.isRtl() ? 'جارٍ الحفظ…' : 'Saving…') : (langService.isRtl() ? 'تأكيد الحجز' : 'Confirm Booking') }}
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
    .appointments-page {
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

    .filter-tabs {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
      border-bottom: 1px solid var(--color-border-subtle);
      padding-bottom: 0.75rem;
    }

    .filter-btn {
      padding: 0.45rem 1rem;
      border-radius: var(--radius-pill);
      border: 1px solid transparent;
      background: transparent;
      color: var(--color-text-muted);
      font-size: 0.875rem;
      font-weight: 600;
      cursor: pointer;
      white-space: nowrap;

      &:hover {
        color: var(--color-primary-base);
      }

      &.active {
        background: var(--color-primary-surface);
        color: var(--color-primary-dark);
        border-color: rgba(8, 131, 149, 0.25);
      }
    }

    .dark-theme .filter-btn.active {
      background: var(--color-surface-tint);
      color: var(--color-primary-accent);
    }

    .appointments-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr));
      gap: 1.5rem;
    }

    .appointment-card {
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 1.25rem;
    }

    .card-head {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 0.75rem;
    }

    .doctor-meta {
      display: flex;
      align-items: center;
      gap: 0.75rem;

      .doc-icon {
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

      .doc-name {
        font-size: 1.05rem;
        font-weight: 700;
        color: var(--color-text-main);
      }

      .doc-spec {
        font-size: 0.8rem;
        color: var(--color-text-muted);
      }
    }

    .clinic-location {
      display: flex;
      align-items: center;
      gap: 0.45rem;
      font-size: 0.875rem;
      color: var(--color-text-main);
      font-weight: 600;
      margin-bottom: 0.75rem;

      .material-symbols-outlined {
        font-size: 1.15rem;
        color: var(--color-primary-base);
      }
    }

    .date-time-box {
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
      font-size: 0.825rem;
      color: var(--color-text-muted);

      .dt-item {
        display: flex;
        align-items: center;
        gap: 0.4rem;

        .material-symbols-outlined {
          font-size: 1rem;
        }
      }
    }

    .queue-number-box {
      margin-top: 0.75rem;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0.5rem 0.85rem;
      background: var(--color-surface-tint);
      border-radius: var(--radius-sm);
      border: 1px solid rgba(8, 131, 149, 0.2);

      .q-label {
        font-size: 0.8rem;
        color: var(--color-text-muted);
      }

      .q-num {
        font-size: 1.1rem;
        font-weight: 800;
        color: var(--color-primary-dark);
      }
    }

    .dark-theme .queue-number-box .q-num {
      color: var(--color-primary-accent);
    }

    .card-footer {
      display: flex;
      justify-content: flex-end;
      padding-top: 0.75rem;
      border-top: 1px solid var(--color-border-subtle);

      .btn-sm {
        padding: 0.4rem 0.85rem;
        font-size: 0.825rem;
      }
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
        color: var(--color-primary-base);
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
      max-width: 520px;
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
export class AppointmentsComponent implements OnInit {
  private appointmentService = inject(AppointmentService);
  private clinicService = inject(ClinicService);
  private authService = inject(AuthService);
  public langService = inject(LanguageService);
  private fb = inject(FormBuilder);

  public user = this.authService.currentUser;
  public appointments = signal<AppointmentDto[]>([]);
  public doctors = signal<DoctorDto[]>([]);
  public clinics = signal<ClinicDto[]>([]);
  public errorMessage = signal('');
  public successMessage = signal('');
  public saving = signal(false);
  public filterStatus = signal<string>('All');
  public showBookModal = false;

  public bookForm = this.fb.group({
    doctorId: ['', Validators.required],
    clinicId: ['', Validators.required],
    appointmentDateTime: [this.defaultAppointmentDate(), Validators.required],
    type: ['FirstVisit'],
    notes: ['']
  });

  ngOnInit(): void {
    this.loadAppointments();
    this.loadProviders();
  }

  loadAppointments(): void {
    const patientId = this.user()?.patientId;
    if (!patientId) {
      this.errorMessage.set(this.langService.isRtl() ? 'تعذر تحديد ملف المريض. سجل الدخول مرة أخرى.' : 'Unable to identify the patient record. Please sign in again.');
      return;
    }
    this.appointmentService.getAppointments(patientId).subscribe({
      next: (res) => this.appointments.set(res),
      error: () => this.errorMessage.set(this.langService.isRtl() ? 'تعذر تحميل مواعيدك من الخادم.' : 'Could not load your appointments from the server.')
    });
  }

  private loadProviders(): void {
    this.clinicService.getDoctors().subscribe({
      next: (doctors) => this.doctors.set(doctors),
      error: () => this.errorMessage.set(this.langService.isRtl() ? 'تعذر تحميل قائمة الأطباء.' : 'Could not load doctors.')
    });
    this.clinicService.getClinics(1, 100).subscribe({
      next: (response) => this.clinics.set(response.items.filter((clinic) => clinic.isActive)),
      error: () => this.errorMessage.set(this.langService.isRtl() ? 'تعذر تحميل قائمة العيادات.' : 'Could not load clinics.')
    });
  }

  private defaultAppointmentDate(): string {
    const date = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    date.setMinutes(0, 0, 0);
    date.setHours(11);
    const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
    return local.toISOString().slice(0, 16);
  }

  filteredAppointments(): AppointmentDto[] {
    const status = this.filterStatus();
    if (status === 'All') return this.appointments();
    return this.appointments().filter((a) => a.status === status);
  }

  getStatusBadgeClass(status: AppointmentStatus): string {
    switch (status) {
      case 'Confirmed': return 'badge-success';
      case 'Pending': return 'badge-warning';
      case 'Completed': return 'badge-info';
      case 'Cancelled':
      case 'NoShow': return 'badge-danger';
      default: return 'badge-teal';
    }
  }

  openBookModal(): void {
    this.showBookModal = true;
  }

  closeBookModal(): void {
    this.showBookModal = false;
  }

  onBookSubmit(): void {
    if (this.bookForm.invalid) return;
    const patientId = this.user()?.patientId;
    if (!patientId) return;
    const val = this.bookForm.value;
    const start = new Date(val.appointmentDateTime!);
    const end = new Date(start.getTime() + 30 * 60 * 1000);
    const toDate = (date: Date) => {
      const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
      return local.toISOString();
    };
    const startIso = toDate(start);
    const endIso = toDate(end);
    this.saving.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');
    this.appointmentService.createAppointment({
      patientId,
      doctorId: Number(val.doctorId),
      clinicId: Number(val.clinicId),
      appointmentDate: startIso.slice(0, 10),
      startTime: `${startIso.slice(11, 16)}:00`,
      endTime: `${endIso.slice(11, 16)}:00`,
      notes: val.notes || null
    }).subscribe({
      next: (appointment) => {
        this.appointments.update((list) => [appointment, ...list]);
        this.successMessage.set(this.langService.isRtl() ? 'تم حفظ الموعد بنجاح.' : 'Appointment booked successfully.');
        this.saving.set(false);
        this.closeBookModal();
      },
      error: () => {
        this.errorMessage.set(this.langService.isRtl() ? 'فشل حفظ الموعد. تحقق من الطبيب والعيادة والوقت المختار.' : 'Could not book the appointment. Check the doctor, clinic, and selected time.');
        this.saving.set(false);
      }
    });
  }

  cancelAppointment(id: string): void {
    this.appointmentService.updateStatus(id, 'Cancelled').subscribe({
      next: (appointment) => {
        this.appointments.update((list) => list.map((item) => item.id === id ? appointment : item));
        this.successMessage.set(this.langService.isRtl() ? 'تم إلغاء الموعد.' : 'Appointment cancelled successfully.');
      },
      error: () => this.errorMessage.set(this.langService.isRtl() ? 'تعذر إلغاء الموعد. حاول مرة أخرى.' : 'Could not cancel the appointment. Please try again.')
    });
  }
}

