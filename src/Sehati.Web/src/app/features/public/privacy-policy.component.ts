import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LanguageService } from '../../core/services/language.service';
import { PublicPageShellComponent } from './public-page-shell.component';

@Component({
  selector: 'app-privacy-policy',
  standalone: true,
  imports: [RouterLink, PublicPageShellComponent],
  template: `
    <app-public-page-shell
      badgeIcon="verified_user"
      [badgeText]="langService.isRtl() ? 'حماية البيانات والخصوصية • القانون المصري 151/2020' : 'Data Protection • Egyptian Law 151/2020 & HIPAA'"
      [title]="langService.isRtl() ? 'سياسة الخصوصية وأمان البيانات الصحية' : 'Privacy Policy & Health Data Security'"
      [subtitle]="langService.isRtl()
        ? 'في منصة صِحّتي، بياناتك الطبية ملكك وحدك. تعتمد المنظومة على مبدأ السيادة الكاملة للمريض وعدم الثقة (Zero-Trust Consent) لحماية خصوصيتك في كل عيادة ومستشفى.'
        : 'At Sehati, you hold complete ownership of your medical record. Our architecture enforces Zero-Trust patient consent and sovereign encryption across every clinic and ER.'"
    >
      <div class="policy-cards-grid">
        @for (item of pillars; track item.icon) {
          <article class="info-card">
            <div class="card-icon-wrap" [class]="item.color">
              <span class="material-symbols-outlined">{{ item.icon }}</span>
            </div>
            <h2>{{ langService.isRtl() ? item.titleAr : item.titleEn }}</h2>
            <p>{{ langService.isRtl() ? item.descAr : item.descEn }}</p>
            <ul class="mini-points">
              @for (pt of (langService.isRtl() ? item.pointsAr : item.pointsEn); track pt) {
                <li>
                  <span class="material-symbols-outlined">check_circle</span>
                  <span>{{ pt }}</span>
                </li>
              }
            </ul>
          </article>
        }
      </div>

      <section class="action-callout">
        <div>
          <h3>{{ langService.isRtl() ? 'هل تريد التحكم في أذونات ملفك الطبي الآن؟' : 'Want to manage your medical access permissions?' }}</h3>
          <p>{{ langService.isRtl() ? 'يمكنك مراجعة كافة الأطباء والعيادات المصرح لها أو إلغاء أي تصريح بنقرة واحدة.' : 'Review every authorized clinic or physician and revoke consent with one click.' }}</p>
        </div>
        <div class="callout-btns">
          <a routerLink="/consent" class="btn-solid">
            <span class="material-symbols-outlined">shield_person</span>
            <span>{{ langService.isRtl() ? 'إدارة الأذونات' : 'Manage Consent' }}</span>
          </a>
          <a routerLink="/support" class="btn-outline">
            <span>{{ langService.isRtl() ? 'تواصل مع مسؤول الخصوصية' : 'Contact Privacy Support' }}</span>
          </a>
        </div>
      </section>
    </app-public-page-shell>
  `,
  styles: [`
    .policy-cards-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 1.5rem;
      margin-bottom: 2.25rem;
    }

    .info-card {
      background: var(--color-surface-card, #FFFFFF);
      border: 1px solid var(--color-border-subtle, #E2E8F0);
      border-radius: 22px;
      padding: 1.75rem;
      display: flex;
      flex-direction: column;
      gap: 0.85rem;
      box-shadow: 0 8px 24px -10px rgba(10, 77, 104, 0.08);
    }

    :host-context([data-theme="dark"]) .info-card,
    :host-context(.dark-theme) .info-card {
      background: #082635;
      border-color: rgba(5, 191, 219, 0.18);
    }

    .card-icon-wrap {
      width: 48px;
      height: 48px;
      border-radius: 14px;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .card-icon-wrap.teal { background: rgba(8, 131, 149, 0.12); color: #088395; }
    .card-icon-wrap.emerald { background: rgba(16, 185, 129, 0.12); color: #059669; }
    .card-icon-wrap.red { background: rgba(239, 68, 68, 0.12); color: #DC2626; }
    .card-icon-wrap.purple { background: rgba(139, 92, 246, 0.12); color: #7C3AED; }

    .info-card h2 {
      margin: 0;
      font-size: 1.18rem;
      font-weight: 800;
    }

    .info-card p {
      margin: 0;
      font-size: 0.94rem;
      line-height: 1.7;
      color: var(--color-text-muted, #64748B);
    }

    .mini-points {
      list-style: none;
      margin: 0.25rem 0 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }

    .mini-points li {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      font-size: 0.88rem;
      font-weight: 600;
    }

    .mini-points .material-symbols-outlined {
      font-size: 1.05rem;
      color: #059669;
    }

    .action-callout {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1.5rem;
      flex-wrap: wrap;
      padding: 1.75rem 2rem;
      border-radius: 22px;
      background: rgba(8, 131, 149, 0.07);
      border: 1px solid rgba(8, 131, 149, 0.22);
    }

    .action-callout h3 { margin: 0 0 0.35rem; font-size: 1.15rem; font-weight: 800; }
    .action-callout p { margin: 0; font-size: 0.92rem; color: var(--color-text-muted, #64748B); }

    .callout-btns { display: flex; gap: 0.75rem; flex-wrap: wrap; }

    .btn-solid, .btn-outline {
      display: inline-flex;
      align-items: center;
      gap: 0.45rem;
      padding: 0.7rem 1.35rem;
      border-radius: 9999px;
      font-size: 0.9rem;
      font-weight: 800;
      text-decoration: none;
    }

    .btn-solid {
      background: linear-gradient(135deg, #0A4D68, #088395);
      color: #FFFFFF;
    }

    .btn-outline {
      background: var(--color-surface-card, #FFFFFF);
      border: 1px solid var(--color-border-subtle, #E2E8F0);
      color: var(--color-text-main, #0F172A);
    }

    @media (max-width: 768px) {
      .policy-cards-grid { grid-template-columns: 1fr; }
    }
  `]
})
export class PrivacyPolicyComponent {
  langService = inject(LanguageService);

  readonly pillars = [
    {
      icon: 'shield',
      color: 'teal',
      titleAr: '1. سيادة المريض ومبدأ عدم الثقة (Zero-Trust)',
      titleEn: '1. Patient Data Sovereignty & Zero-Trust',
      descAr: 'لا يمكن لأي طبيب أو عيادة أو موظف استقبال الاطلاع على تاريخك المرضي أو تشخيصاتك دون موافقتك الصريحة والمحددة بمدة زمنية.',
      descEn: 'No doctor, clinic, or staff member can access your medical history or clinical notes without your explicit, time-bound consent.',
      pointsAr: ['صلاحية عرض فقط أو عرض وإضافة', 'إلغاء فوري للتصريح في أي لحظة', 'فصل إداري تام لموظفي الاستقبال'],
      pointsEn: ['View-Only vs. View & Add permission scopes', 'Instant one-click revocation at any time', 'Receptionists restricted to administrative scheduling only']
    },
    {
      icon: 'lock',
      color: 'emerald',
      titleAr: '2. التشفير المصرفي وحماية كلمات المرور',
      titleEn: '2. End-to-End Encryption & Credential Safety',
      descAr: 'تُشفر جميع البيانات أثناء النقل والتخزين مع حماية الهويات والرموز السرية بأحدث معايير الأمان المعتمدة.',
      descEn: 'All records, prescriptions, and credentials are protected with encrypted transport, salted password hashing, and short-lived JWT tokens.',
      pointsAr: ['تشفير AES-256 واتصال HTTPS/TLS 1.3', 'تجزئة كلمات المرور بمعايير قوية', 'انتهاء تلقائي للجلسات وتدوير الرموز'],
      pointsEn: ['AES-256 encryption & TLS 1.3 transport', 'Salted cryptographic password hashing', 'Short-lived JWT tokens with refresh rotation']
    },
    {
      icon: 'emergency',
      color: 'red',
      titleAr: '3. تقليل البيانات في بروتوكول الطوارئ QR',
      titleEn: '3. Data Minimization in Emergency QR Protocol',
      descAr: 'عند مسح كود الطوارئ في حالات الإسعاف الحرجة، يظهر للمسعف المؤشرات المنقذة للحياة فقط بينما تظل باقي الزيارات مغلقة.',
      descEn: 'Scanning the Emergency Rescue QR reveals strictly life-saving vitals while keeping full visit histories and diagnoses private.',
      pointsAr: ['فصيلة الدم والحساسيات الحرجة فقط', 'إشعار فوري لجهات اتصال الطوارئ', 'تسجيل وقت وموقع كل عملية مسح'],
      pointsEn: ['Blood group, critical allergies & ICE contacts only', 'Automated alert dispatch on emergency access', 'Every scan logged in immutable audit history']
    },
    {
      icon: 'history',
      color: 'purple',
      titleAr: '4. سجل تدقيق غير قابل للتلاعب (WORM)',
      titleEn: '4. Immutable Security Audit Trail',
      descAr: 'يتم توثيق كل عملية دخول أو قراءة أو تعديل على ملفك الطبي بهوية المستخدم والطابع الزمني وعنوان الشبكة.',
      descEn: 'Every read, diagnosis entry, consent change, or emergency view is permanently recorded with actor identity, timestamp, and IP.',
      pointsAr: ['رقابة كاملة للمريض على سجل المشاهدات', 'تتبع وصول العيادات والأطباء', 'امتثال كامل لقانون 151/2020 و HIPAA'],
      pointsEn: ['Transparent audit visibility for access governance', 'Full accountability across clinics & providers', 'Aligned with Egyptian Law 151/2020 & HIPAA']
    }
  ];
}
