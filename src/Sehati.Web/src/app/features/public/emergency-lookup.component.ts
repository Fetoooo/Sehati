import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { LanguageService } from '../../core/services/language.service';
import { PublicPageShellComponent } from './public-page-shell.component';

@Component({
  selector: 'app-emergency-lookup',
  standalone: true,
  imports: [FormsModule, RouterLink, PublicPageShellComponent],
  template: `
    <app-public-page-shell
      badgeIcon="emergency"
      [badgeText]="langService.isRtl() ? 'بروتوكول الإنقاذ العاجل • استجابة أقل من ثانيتين' : 'Acute ER Triage Protocol • < 2s Retrieval'"
      [title]="langService.isRtl() ? 'بوابة طوارئ QR السريعة' : 'Emergency Rescue QR Portal'"
      [subtitle]="langService.isRtl()
        ? 'أدخل الكود الصحي الموحد للمريض لاستعراض البيانات الطبية المنقذة للحياة فوراً (فصيلة الدم، الحساسيات الحرجة، وجهات اتصال الطوارئ).'
        : 'Enter a patient’s Unified Health ID to immediately retrieve life-saving vitals (blood group, critical allergies, and emergency contacts).'"
    >
      <div class="er-lookup-grid">
        <div class="lookup-card">
          <div class="er-icon-header">
            <span class="material-symbols-outlined">qr_code_scanner</span>
            <h2>{{ langService.isRtl() ? 'استعلام طوارئ بالكود الصحي الموحد' : 'Lookup by Unified Patient ID' }}</h2>
          </div>
          <p class="lookup-desc">
            {{ langService.isRtl()
              ? 'مخصص لفرق الإسعاف وأطباء الطوارئ عند تعذر تواصل المريض. تظل السجلات الكاملة محمية ولا يظهر سوى ملخص الإنقاذ.'
              : 'Built for EMTs and ER clinicians during trauma triage. Full medical records stay locked; only life-critical fields are surfaced.' }}
          </p>

          <form (ngSubmit)="openEmergencyProfile()" class="lookup-form">
            <label for="erUnifiedId">
              {{ langService.isRtl() ? 'الكود الصحي الموحد (مثال: SH-2026-000001)' : 'Unified Patient ID (e.g. SH-2026-000001)' }}
            </label>
            <div class="lookup-input-row">
              <input
                id="erUnifiedId"
                type="text"
                [(ngModel)]="unifiedIdInput"
                name="unifiedId"
                placeholder="SH-2026-000001"
                class="font-mono"
                required
              />
              <button type="submit" class="btn-er-search" [disabled]="!unifiedIdInput.trim()">
                <span class="material-symbols-outlined">search</span>
                <span>{{ langService.isRtl() ? 'عرض ملف الطوارئ' : 'Open ER Profile' }}</span>
              </button>
            </div>
          </form>

          @if (authService.isAuthenticated()) {
            <div class="my-card-box">
              <div>
                <strong>{{ langService.isRtl() ? 'أنت مسجل الدخول حالياً' : 'You are currently signed in' }}</strong>
                <p>{{ langService.isRtl() ? 'يمكنك فتح وتعديل بطاقة الطوارئ الخاصة بك أو طباعة رمز QR.' : 'View, update, or print your personal Emergency QR card.' }}</p>
              </div>
              <a routerLink="/emergency" class="btn-my-er">
                <span class="material-symbols-outlined">badge</span>
                <span>{{ langService.isRtl() ? 'بطاقة الطوارئ الخاصة بي' : 'My Emergency Card' }}</span>
              </a>
            </div>
          }
        </div>

        <aside class="er-info-card">
          <h3>{{ langService.isRtl() ? 'ماذا يظهر في بطاقة الطوارئ؟' : 'What Is Exposed in Emergency Mode?' }}</h3>
          <ul class="er-list">
            <li><span class="material-symbols-outlined">bloodtype</span><span>{{ langService.isRtl() ? 'فصيلة الدم الدقيقة (Blood Group)' : 'Verified Blood Type' }}</span></li>
            <li><span class="material-symbols-outlined">warning</span><span>{{ langService.isRtl() ? 'الحساسيات الدوائية والغذائية الحرجة' : 'Critical Drug & Food Allergies' }}</span></li>
            <li><span class="material-symbols-outlined">medication</span><span>{{ langService.isRtl() ? 'الأدوية المزمنة والملاحظات الإسعافية' : 'Active Medications & Implant Notes' }}</span></li>
            <li><span class="material-symbols-outlined">call</span><span>{{ langService.isRtl() ? 'رقم اتصال الطوارئ السريع' : 'Emergency Contact (ICE)' }}</span></li>
          </ul>
        </aside>
      </div>
    </app-public-page-shell>
  `,
  styles: [`
    .er-lookup-grid {
      display: grid;
      grid-template-columns: 1.45fr 1fr;
      gap: 1.5rem;
    }

    .lookup-card, .er-info-card {
      background: var(--color-surface-card, #FFFFFF);
      border: 1px solid var(--color-border-subtle, #E2E8F0);
      border-radius: 22px;
      padding: 1.75rem;
    }

    :host-context([data-theme="dark"]) .lookup-card,
    :host-context([data-theme="dark"]) .er-info-card,
    :host-context(.dark-theme) .lookup-card,
    :host-context(.dark-theme) .er-info-card {
      background: #082635;
      border-color: rgba(5, 191, 219, 0.18);
    }

    .er-icon-header {
      display: flex;
      align-items: center;
      gap: 0.65rem;
      margin-bottom: 0.75rem;
      color: #DC2626;
    }

    .er-icon-header h2 {
      margin: 0;
      font-size: 1.25rem;
      font-weight: 800;
      color: var(--color-text-main, #0F172A);
    }

    .lookup-desc {
      margin: 0 0 1.25rem;
      font-size: 0.94rem;
      line-height: 1.7;
      color: var(--color-text-muted, #64748B);
    }

    .lookup-form {
      display: flex;
      flex-direction: column;
      gap: 0.55rem;
    }

    .lookup-form label {
      font-size: 0.88rem;
      font-weight: 800;
    }

    .lookup-input-row {
      display: flex;
      gap: 0.75rem;
      flex-wrap: wrap;
    }

    .lookup-input-row input {
      flex: 1;
      min-width: 0;
      width: 100%;
      height: 48px;
      padding: 0 1rem;
      border-radius: 14px;
      border: 1px solid var(--color-border-subtle, #E2E8F0);
      background: var(--color-bg-app, #F8FAFC);
      color: var(--color-text-main, #0F172A);
      font-size: 1rem;
      outline: none;
    }

    .font-mono { font-family: monospace; }

    .btn-er-search {
      display: inline-flex;
      align-items: center;
      gap: 0.45rem;
      height: 48px;
      padding: 0 1.35rem;
      border-radius: 14px;
      border: none;
      background: linear-gradient(135deg, #DC2626, #EF4444);
      color: #FFFFFF;
      font-size: 0.94rem;
      font-weight: 800;
      cursor: pointer;
    }

    .btn-er-search:disabled { opacity: 0.55; cursor: not-allowed; }

    .my-card-box {
      margin-top: 1.5rem;
      padding: 1.15rem 1.25rem;
      border-radius: 16px;
      background: rgba(8, 131, 149, 0.08);
      border: 1px solid rgba(8, 131, 149, 0.22);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      flex-wrap: wrap;
    }

    .my-card-box p { margin: 0.2rem 0 0; font-size: 0.86rem; color: var(--color-text-muted, #64748B); }

    .btn-my-er {
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      padding: 0.65rem 1.15rem;
      border-radius: 9999px;
      background: linear-gradient(135deg, #0A4D68, #088395);
      color: #FFFFFF;
      font-size: 0.86rem;
      font-weight: 800;
      text-decoration: none;
    }

    .er-info-card h3 {
      margin: 0 0 1rem;
      font-size: 1.1rem;
      font-weight: 800;
    }

    .er-list {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: 0.9rem;
    }

    .er-list li {
      display: flex;
      align-items: center;
      gap: 0.65rem;
      font-size: 0.92rem;
      font-weight: 600;
    }

    .er-list .material-symbols-outlined {
      color: #DC2626;
      font-size: 1.25rem;
    }

    @media (max-width: 820px) {
      .er-lookup-grid { grid-template-columns: 1fr; }
    }

    @media (max-width: 480px) {
      .lookup-card, .er-info-card {
        padding: 1.25rem;
      }

      .lookup-input-row {
        flex-direction: column;
      }

      .btn-er-search,
      .btn-my-er {
        width: 100%;
        justify-content: center;
      }
    }
  `]
})
export class EmergencyLookupComponent {
  authService = inject(AuthService);
  langService = inject(LanguageService);
  private router = inject(Router);

  unifiedIdInput = '';

  openEmergencyProfile(): void {
    const id = this.unifiedIdInput.trim();
    if (!id) return;
    this.router.navigate(['/emergency-public', id]);
  }
}
