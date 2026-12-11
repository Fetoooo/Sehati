import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LanguageService } from '../../core/services/language.service';
import { PublicPageShellComponent } from './public-page-shell.component';

@Component({
  selector: 'app-terms-of-service',
  standalone: true,
  imports: [RouterLink, PublicPageShellComponent],
  template: `
    <app-public-page-shell
      badgeIcon="gavel"
      [badgeText]="langService.isRtl() ? 'الإطار التنظيمي والقانوني • تحديث 2026' : 'Legal Governance & Terms • 2026 Edition'"
      [title]="langService.isRtl() ? 'الشروط والأحكام لاستخدام منصة صِحّتي' : 'Terms of Service'"
      [subtitle]="langService.isRtl()
        ? 'توضح هذه الشروط حقوق والتزامات المرضى والأطباء والمنشآت الطبية وموظفي الاستقبال عند استخدام منظومة صِحّتي.'
        : 'These terms govern account responsibilities, clinical documentation accuracy, consent authorization, and platform usage across all Sehati user roles.'"
    >
      <div class="terms-grid">
        @for (section of sections; track section.num) {
          <article class="term-card">
            <div class="term-num">{{ section.num }}</div>
            <div class="term-body">
              <h2>{{ langService.isRtl() ? section.titleAr : section.titleEn }}</h2>
              <p>{{ langService.isRtl() ? section.bodyAr : section.bodyEn }}</p>
            </div>
          </article>
        }
      </div>

      <div class="terms-footer-cta">
        <a routerLink="/auth/register" class="btn-solid">
          <span class="material-symbols-outlined">person_add</span>
          <span>{{ langService.isRtl() ? 'إنشاء حسابك في صِحّتي' : 'Create Your Sehati Account' }}</span>
        </a>
        <a routerLink="/privacy" class="btn-outline">
          <span>{{ langService.isRtl() ? 'قراءة سياسة الخصوصية' : 'Read Privacy Policy' }}</span>
        </a>
      </div>
    </app-public-page-shell>
  `,
  styles: [`
    .terms-grid {
      display: flex;
      flex-direction: column;
      gap: 1.15rem;
      margin-bottom: 2rem;
    }

    .term-card {
      display: flex;
      align-items: flex-start;
      gap: 1.15rem;
      padding: 1.5rem 1.75rem;
      border-radius: 20px;
      background: var(--color-surface-card, #FFFFFF);
      border: 1px solid var(--color-border-subtle, #E2E8F0);
      box-shadow: 0 6px 20px -10px rgba(10, 77, 104, 0.08);
    }

    :host-context([data-theme="dark"]) .term-card,
    :host-context(.dark-theme) .term-card {
      background: #082635;
      border-color: rgba(5, 191, 219, 0.18);
    }

    .term-num {
      width: 38px;
      height: 38px;
      border-radius: 12px;
      background: linear-gradient(135deg, #0A4D68, #088395);
      color: #FFFFFF;
      font-weight: 900;
      font-size: 1rem;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .term-body h2 {
      margin: 0 0 0.45rem;
      font-size: 1.12rem;
      font-weight: 800;
    }

    .term-body p {
      margin: 0;
      font-size: 0.94rem;
      line-height: 1.75;
      color: var(--color-text-muted, #64748B);
    }

    .terms-footer-cta {
      display: flex;
      gap: 0.85rem;
      flex-wrap: wrap;
    }

    .btn-solid, .btn-outline {
      display: inline-flex;
      align-items: center;
      gap: 0.45rem;
      padding: 0.75rem 1.45rem;
      border-radius: 9999px;
      font-size: 0.92rem;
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

    @media (max-width: 640px) {
      .term-card { flex-direction: column; gap: 0.75rem; }
    }
  `]
})
export class TermsOfServiceComponent {
  langService = inject(LanguageService);

  readonly sections = [
    {
      num: '1',
      titleAr: 'دقة بيانات الهوية والكود الصحي الموحد',
      titleEn: 'Identity Accuracy & Unified Patient ID',
      bodyAr: 'يلتزم المستخدم بإدخال بيانات شخصية ومهنية صحيحة عند التسجيل. يُمنح كل مريض كوداً صحياً موحداً واحداً مدى الحياة (SH-YYYY-NNNNNN) ولا يجوز إنشاء حسابات مكررة أو انتحال صفة ممارس صحي.',
      bodyEn: 'Users must provide accurate identity and contact details upon registration. Each patient receives one lifetime Unified Patient ID (SH-YYYY-NNNNNN); duplicate accounts or practitioner impersonation are strictly prohibited.'
    },
    {
      num: '2',
      titleAr: 'اعتماد الأطباء والالتزام المهني',
      titleEn: 'Clinician Licensing & Clinical Responsibility',
      bodyAr: 'يُشترط للأطباء إدخال رقم ترخيص مزاولة المهنة والتخصص الصحيح. يظل الطبيب المعالج مسؤولاً مهنياً وقانونياً عن التشخيصات والروشتات الرقمية المسجلة باسمه عبر المنصة.',
      bodyEn: 'Physicians must hold valid medical syndicate licensing. The authoring doctor remains solely responsible clinically and legally for diagnoses, encounter notes, and digital prescriptions issued under their credentials.'
    },
    {
      num: '3',
      titleAr: 'إخلاء المسؤولية الطبية في حالات الطوارئ',
      titleEn: 'Emergency Disclaimer & Clinical Support',
      bodyAr: 'منصة صِحّتي أداة لتنظيم السجلات الطبية وتيسير تبادلها بإذن المريض ولا تُعد بديلاً عن التقييم الطبي العاجل أو خدمات الإسعاف المباشرة في الحالات المهددة للحياة.',
      bodyEn: 'Sehati facilitates organized clinical record access and rapid ER vitals lookup, and does not replace direct emergency medical dispatch or in-person clinical judgment.'
    },
    {
      num: '4',
      titleAr: 'إدارة الأذونات وسجلات التدقيق',
      titleEn: 'Consent Governance & Audit Accountability',
      bodyAr: 'يحتفظ المريض بحق منح أو إلغاء صلاحية الاطلاع أو الإضافة للعيادات والأطباء في أي وقت، وتُحفظ جميع محاولات الوصول في سجل تدقيق غير قابل للتعديل حمايةً لأمن المنظومة.',
      bodyEn: 'Patients control view and record-addition grants at any time. All portal lookups and record edits are logged permanently in security audit trails to protect platform integrity.'
    },
    {
      num: '5',
      titleAr: 'توفر الخدمة والتعديلات المستقبلية',
      titleEn: 'Service Availability & Policy Updates',
      bodyAr: 'تعمل المنصة على ضمان استمرارية الخدمة وتحديث ضوابط الأمان بما يتوافق مع التشريعات الصحية المصرية. استمرارك في استخدام المنظومة يُعد موافقة على التحديثات المعلنة.',
      bodyEn: 'We continuously maintain system reliability and update security controls in alignment with Egyptian healthcare regulations. Continued usage constitutes acceptance of published updates.'
    }
  ];
}
