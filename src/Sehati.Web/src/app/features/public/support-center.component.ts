import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { LanguageService } from '../../core/services/language.service';
import { PublicPageShellComponent } from './public-page-shell.component';

@Component({
  selector: 'app-support-center',
  standalone: true,
  imports: [FormsModule, RouterLink, PublicPageShellComponent],
  template: `
    <app-public-page-shell
      badgeIcon="support_agent"
      [badgeText]="langService.isRtl() ? 'الدعم الفني والإرشاد • متاح على مدار الساعة' : '24/7 Help Center & Portal Guidance'"
      [title]="langService.isRtl() ? 'مركز المساعدة والدعم الفني' : 'Help & Support Center'"
      [subtitle]="langService.isRtl()
        ? 'إجابات سريعة وأدلة استخدام مخصصة للمرضى والأطباء وموظفي الاستقبال، مع نموذج تواصل مباشر مع فريق الدعم.'
        : 'Role-tailored troubleshooting, quick portal shortcuts, and direct support assistance for patients, doctors, and clinic staff.'"
    >
      <!-- Quick Role Guides -->
      <section class="guides-grid">
        @for (guide of roleGuides; track guide.route) {
          <a [routerLink]="guide.route" class="guide-card">
            <div class="guide-icon" [class]="guide.color">
              <span class="material-symbols-outlined">{{ guide.icon }}</span>
            </div>
            <h3>{{ langService.isRtl() ? guide.titleAr : guide.titleEn }}</h3>
            <p>{{ langService.isRtl() ? guide.descAr : guide.descEn }}</p>
            <span class="guide-link">
              <span>{{ langService.isRtl() ? 'الانتقال للبوابة' : 'Open Portal' }}</span>
              <span class="material-symbols-outlined flip-rtl">arrow_forward</span>
            </span>
          </a>
        }
      </section>

      <!-- Interactive Support Ticket Box -->
      <section class="support-split">
        <div class="faq-box">
          <h2>{{ langService.isRtl() ? 'أكثر الاستفسارات شيوعاً' : 'Common Questions' }}</h2>
          <div class="quick-q-list">
            @for (q of quickFaqs; track q.qEn) {
              <div class="quick-q-item">
                <strong>{{ langService.isRtl() ? q.qAr : q.qEn }}</strong>
                <p>{{ langService.isRtl() ? q.aAr : q.aEn }}</p>
              </div>
            }
          </div>
        </div>

        <div class="contact-card">
          <h2>{{ langService.isRtl() ? 'أرسل طلب مساعدة فورية' : 'Send a Support Request' }}</h2>
          @if (submitted()) {
            <div class="ticket-success">
              <span class="material-symbols-outlined">check_circle</span>
              <div>
                <strong>{{ langService.isRtl() ? 'تم استلام رسالتك بنجاح!' : 'Support Request Received!' }}</strong>
                <p>{{ langService.isRtl() ? 'سيتواصل معك فريق دعم صِحّتي عبر البريد الإلكتروني المسجل قريباً.' : 'The Sehati support team will respond to your email shortly.' }}</p>
              </div>
            </div>
            <button type="button" class="btn-reset" (click)="resetForm()">
              {{ langService.isRtl() ? 'إرسال استفسار آخر' : 'Send Another Inquiry' }}
            </button>
          } @else {
            <form (ngSubmit)="submitTicket()" class="support-form">
              <label>
                <span>{{ langService.isRtl() ? 'البريد الإلكتروني أو الهاتف' : 'Email or Phone' }}</span>
                <input type="text" [(ngModel)]="contact" name="contact" required [placeholder]="langService.isRtl() ? 'name@example.com' : 'name@example.com'" />
              </label>
              <label>
                <span>{{ langService.isRtl() ? 'الفئة' : 'Topic' }}</span>
                <select [(ngModel)]="topic" name="topic">
                  <option value="passport">{{ langService.isRtl() ? 'الجواز الصحي الموحد' : 'Unified Health Passport' }}</option>
                  <option value="consent">{{ langService.isRtl() ? 'الأذونات والخصوصية' : 'Consent & Privacy' }}</option>
                  <option value="clinic">{{ langService.isRtl() ? 'انضمام عيادة أو طبيب' : 'Clinic / Doctor Onboarding' }}</option>
                  <option value="technical">{{ langService.isRtl() ? 'مشكلة تقنية' : 'Technical Issue' }}</option>
                </select>
              </label>
              <label>
                <span>{{ langService.isRtl() ? 'تفاصيل الرسالة' : 'Message Details' }}</span>
                <textarea [(ngModel)]="message" name="message" rows="4" required [placeholder]="langService.isRtl() ? 'اشرح لنا كيف يمكننا مساعدتك...' : 'Describe how we can help...'"></textarea>
              </label>
              <button type="submit" class="btn-submit" [disabled]="!contact.trim() || !message.trim()">
                <span class="material-symbols-outlined">send</span>
                <span>{{ langService.isRtl() ? 'إرسال الطلب' : 'Submit Request' }}</span>
              </button>
            </form>
          }
        </div>
      </section>
    </app-public-page-shell>
  `,
  styles: [`
    .guides-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 1.15rem;
      margin-bottom: 2.25rem;
    }

    .guide-card {
      background: var(--color-surface-card, #FFFFFF);
      border: 1px solid var(--color-border-subtle, #E2E8F0);
      border-radius: 20px;
      padding: 1.4rem;
      text-decoration: none;
      color: inherit;
      display: flex;
      flex-direction: column;
      gap: 0.65rem;
      transition: all 0.25s ease;
    }

    :host-context([data-theme="dark"]) .guide-card,
    :host-context(.dark-theme) .guide-card {
      background: #082635;
      border-color: rgba(5, 191, 219, 0.18);
    }

    .guide-card:hover {
      transform: translateY(-4px);
      border-color: var(--color-primary-base, #088395);
      box-shadow: 0 14px 28px -10px rgba(8, 131, 149, 0.16);
    }

    .guide-icon {
      width: 44px;
      height: 44px;
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .guide-icon.teal { background: rgba(8, 131, 149, 0.12); color: #088395; }
    .guide-icon.emerald { background: rgba(16, 185, 129, 0.12); color: #059669; }
    .guide-icon.red { background: rgba(239, 68, 68, 0.12); color: #DC2626; }
    .guide-icon.purple { background: rgba(139, 92, 246, 0.12); color: #7C3AED; }

    .guide-card h3 { margin: 0; font-size: 1.02rem; font-weight: 800; }
    .guide-card p { margin: 0; font-size: 0.86rem; line-height: 1.6; color: var(--color-text-muted, #64748B); flex: 1; }

    .guide-link {
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
      font-size: 0.84rem;
      font-weight: 800;
      color: var(--color-primary-base, #088395);
    }

    .support-split {
      display: grid;
      grid-template-columns: 1.1fr 1fr;
      gap: 1.5rem;
    }

    .faq-box, .contact-card {
      background: var(--color-surface-card, #FFFFFF);
      border: 1px solid var(--color-border-subtle, #E2E8F0);
      border-radius: 22px;
      padding: 1.75rem;
    }

    :host-context([data-theme="dark"]) .faq-box,
    :host-context([data-theme="dark"]) .contact-card,
    :host-context(.dark-theme) .faq-box,
    :host-context(.dark-theme) .contact-card {
      background: #082635;
      border-color: rgba(5, 191, 219, 0.18);
    }

    .faq-box h2, .contact-card h2 {
      margin: 0 0 1.1rem;
      font-size: 1.2rem;
      font-weight: 800;
    }

    .quick-q-list {
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }

    .quick-q-item {
      padding: 1rem;
      border-radius: 14px;
      background: var(--color-bg-app, #F8FAFC);
      border: 1px solid var(--color-border-subtle, #E2E8F0);
    }

    :host-context([data-theme="dark"]) .quick-q-item,
    :host-context(.dark-theme) .quick-q-item {
      background: #0B3347;
      border-color: rgba(5, 191, 219, 0.16);
    }

    .quick-q-item strong { display: block; font-size: 0.94rem; margin-bottom: 0.35rem; }
    .quick-q-item p { margin: 0; font-size: 0.86rem; line-height: 1.6; color: var(--color-text-muted, #64748B); }

    .support-form {
      display: flex;
      flex-direction: column;
      gap: 0.95rem;
    }

    .support-form label {
      display: flex;
      flex-direction: column;
      gap: 0.4rem;
      font-size: 0.86rem;
      font-weight: 700;
    }

    .support-form input, .support-form select, .support-form textarea {
      border-radius: 12px;
      border: 1px solid var(--color-border-subtle, #E2E8F0);
      background: var(--color-bg-app, #F8FAFC);
      color: var(--color-text-main, #0F172A);
      padding: 0.7rem 0.9rem;
      font-family: inherit;
      font-size: 0.92rem;
      outline: none;
    }

    :host-context([data-theme="dark"]) .support-form input,
    :host-context([data-theme="dark"]) .support-form select,
    :host-context([data-theme="dark"]) .support-form textarea,
    :host-context(.dark-theme) .support-form input,
    :host-context(.dark-theme) .support-form select,
    :host-context(.dark-theme) .support-form textarea {
      background: #0B3347;
      border-color: rgba(5, 191, 219, 0.22);
      color: #F8FAFC;
    }

    .btn-submit, .btn-reset {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      height: 46px;
      padding: 0 1.4rem;
      border-radius: 12px;
      border: none;
      background: linear-gradient(135deg, #0A4D68, #088395);
      color: #FFFFFF;
      font-size: 0.94rem;
      font-weight: 800;
      cursor: pointer;
    }

    .btn-submit:disabled { opacity: 0.55; cursor: not-allowed; }

    .ticket-success {
      display: flex;
      align-items: flex-start;
      gap: 0.75rem;
      padding: 1.1rem;
      border-radius: 14px;
      background: rgba(16, 185, 129, 0.12);
      border: 1px solid rgba(16, 185, 129, 0.3);
      color: #059669;
      margin-bottom: 1rem;
    }

    .ticket-success p { margin: 0.25rem 0 0; font-size: 0.88rem; }

    @media (max-width: 1024px) {
      .guides-grid { grid-template-columns: repeat(2, 1fr); }
      .support-split { grid-template-columns: 1fr; }
    }

    @media (max-width: 600px) {
      .guides-grid { grid-template-columns: 1fr; }
    }
  `]
})
export class SupportCenterComponent {
  langService = inject(LanguageService);

  contact = '';
  topic = 'passport';
  message = '';
  submitted = signal(false);

  readonly roleGuides = [
    {
      icon: 'badge',
      color: 'teal',
      route: '/passport',
      titleAr: 'جواز المريض الصحي',
      titleEn: 'Patient Health Passport',
      descAr: 'استعراض الكود الموحد SH، الحساسية، الأدوية المزمنة، والتحاليل.',
      descEn: 'View your Unified SH ID, allergies, chronic meds, and labs.'
    },
    {
      icon: 'emergency',
      color: 'red',
      route: '/emergency-lookup',
      titleAr: 'طوارئ الإنقاذ السريع',
      titleEn: 'Emergency Rescue Lookup',
      descAr: 'الوصول العاجل لبيانات الطوارئ الحيوية باستخدام الكود الصحي.',
      descEn: 'Instant life-saving vitals lookup by Unified Patient ID.'
    },
    {
      icon: 'stethoscope',
      color: 'emerald',
      route: '/doctor/queue',
      titleAr: 'بوابة الأطباء والعيادات',
      titleEn: 'Doctor & Clinic Portal',
      descAr: 'متابعة طابور المرضى وتحرير الكشوفات والروشتات الرقمية.',
      descEn: 'Manage patient queue and issue digital e-prescriptions.'
    },
    {
      icon: 'lock_open',
      color: 'purple',
      route: '/consent',
      titleAr: 'إدارة الأذونات والموافقة',
      titleEn: 'Consent Governance',
      descAr: 'منح تصاريح الاطلاع المؤقتة للأطباء أو إلغاؤها فوراً.',
      descEn: 'Grant time-bound clinic access or revoke immediately.'
    }
  ];

  readonly quickFaqs = [
    {
      qAr: 'كيف أحصل على رقم صحتي الموحد (SH-YYYY-NNNNNN)؟',
      qEn: 'How do I receive my Unified Health ID (SH-YYYY-NNNNNN)?',
      aAr: 'يتم إصداره تلقائياً وفورياً بمجرد إتمام إنشاء حساب مريض جديد في المنظومة.',
      aEn: 'It is automatically issued the moment you create a Patient account in Sehati.'
    },
    {
      qAr: 'ما شروط كلمة المرور المقبولة عند التسجيل؟',
      qEn: 'What are the password requirements for registration?',
      aAr: '8 أحرف على الأقل تشمل حرفاً كبيراً (A-Z)، حرفاً صغيراً (a-z)، رقماً (0-9)، ورمزاً خاصاً مثل @ أو !.',
      aEn: 'At least 8 characters including uppercase (A-Z), lowercase (a-z), a digit (0-9), and a symbol like @ or !.'
    },
    {
      qAr: 'كيف يرى المسعف بيانات الطوارئ دون كلمة مروري؟',
      qEn: 'How do paramedics view my emergency card without my password?',
      aAr: 'عبر مسح رمز QR الخاص بالطوارئ أو إدخال الكود الموحد في بوابة طوارئ QR، وتظهر فقط فصيلة الدم والحساسيات وجهة الاتصال.',
      aEn: 'By scanning your Emergency QR or entering your Unified ID on the Emergency lookup page—revealing strictly blood type, allergies, and ICE contacts.'
    }
  ];

  submitTicket(): void {
    if (!this.contact.trim() || !this.message.trim()) return;
    this.submitted.set(true);
  }

  resetForm(): void {
    this.message = '';
    this.submitted.set(false);
  }
}
