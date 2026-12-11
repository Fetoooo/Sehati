import { Component, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { LanguageService } from '../../core/services/language.service';
import { ThemeService } from '../../core/services/theme.service';

@Component({
  selector: 'app-public-page-shell',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="pub-shell" [class.rtl]="langService.isRtl()">
      <header class="pub-header">
        <div class="pub-header-inner">
          <a routerLink="/" class="pub-brand">
            <img src="/sehati_logo.png" alt="Sehati" class="pub-logo" />
            <div class="pub-brand-text">
              <span class="pub-ar">صِحّتي</span>
              <span class="pub-en">SEHATI</span>
            </div>
          </a>

          <div class="pub-actions">
            <a routerLink="/" class="pub-home-btn pub-desktop-only">
              <span class="material-symbols-outlined">home</span>
              <span>{{ langService.isRtl() ? 'الصفحة الرئيسية' : 'Main Page' }}</span>
            </a>

            <button
              type="button"
              class="pub-icon-btn"
              (click)="themeService.toggleTheme()"
              [title]="themeService.isDark() ? langService.t('themeLight') : langService.t('themeDark')"
            >
              <span class="material-symbols-outlined">{{ themeService.isDark() ? 'light_mode' : 'dark_mode' }}</span>
            </button>

            <button
              type="button"
              class="pub-lang-btn"
              (click)="langService.toggleLanguage()"
            >
              <span class="material-symbols-outlined">translate</span>
              <span>{{ langService.currentLang() === 'en' ? 'العربية' : 'English' }}</span>
            </button>

            @if (!authService.isAuthenticated()) {
              <a routerLink="/auth/login" class="pub-login-link pub-desktop-only">
                {{ langService.isRtl() ? 'تسجيل الدخول' : 'Sign In' }}
              </a>
              <a routerLink="/auth/register" class="pub-primary-btn pub-desktop-only">
                <span>{{ langService.isRtl() ? 'أنشئ حسابك' : 'Get Started' }}</span>
              </a>
            } @else {
              <a routerLink="/dashboard" class="pub-primary-btn pub-desktop-only">
                <span class="material-symbols-outlined">space_dashboard</span>
                <span>{{ langService.isRtl() ? 'لوحة التحكم' : 'Dashboard' }}</span>
              </a>
            }

            <button
              type="button"
              class="pub-icon-btn pub-mobile-toggle"
              (click)="isMobileMenuOpen.set(!isMobileMenuOpen())"
              [attr.aria-label]="langService.isRtl() ? 'القائمة' : 'Menu'"
            >
              <span class="material-symbols-outlined">{{ isMobileMenuOpen() ? 'close' : 'menu' }}</span>
            </button>
          </div>
        </div>

        @if (isMobileMenuOpen()) {
          <div class="pub-mobile-drawer">
            <a routerLink="/" class="pub-drawer-link" (click)="isMobileMenuOpen.set(false)">
              <span class="material-symbols-outlined">home</span>
              <span>{{ langService.isRtl() ? 'الصفحة الرئيسية' : 'Main Page' }}</span>
            </a>
            @if (!authService.isAuthenticated()) {
              <a routerLink="/auth/login" class="pub-drawer-link" (click)="isMobileMenuOpen.set(false)">
                <span class="material-symbols-outlined">login</span>
                <span>{{ langService.isRtl() ? 'تسجيل الدخول' : 'Sign In' }}</span>
              </a>
              <a routerLink="/auth/register" class="pub-drawer-cta" (click)="isMobileMenuOpen.set(false)">
                <span>{{ langService.isRtl() ? 'أنشئ حسابك الآن' : 'Get Started Free' }}</span>
              </a>
            } @else {
              <a routerLink="/dashboard" class="pub-drawer-cta" (click)="isMobileMenuOpen.set(false)">
                <span class="material-symbols-outlined">space_dashboard</span>
                <span>{{ langService.isRtl() ? 'لوحة التحكم' : 'Dashboard' }}</span>
              </a>
            }
          </div>
        }
      </header>

      <section class="pub-hero">
        <div class="pub-hero-inner">
          <div class="pub-badge">
            <span class="material-symbols-outlined">{{ badgeIcon() }}</span>
            <span>{{ badgeText() }}</span>
          </div>
          <h1>{{ title() }}</h1>
          <p>{{ subtitle() }}</p>
        </div>
      </section>

      <main class="pub-content">
        <ng-content></ng-content>
      </main>

      <footer class="pub-footer">
        <div class="pub-footer-inner">
          <span>© 2026 {{ langService.isRtl() ? 'منصة صِحّتي الذكية للرعاية الصحية' : 'Sehati Smart Healthcare Platform' }}</span>
          <div class="pub-footer-links">
            <a routerLink="/">{{ langService.isRtl() ? 'الرئيسية' : 'Home' }}</a>
            <a routerLink="/privacy">{{ langService.isRtl() ? 'الخصوصية' : 'Privacy' }}</a>
            <a routerLink="/terms">{{ langService.isRtl() ? 'الشروط والأحكام' : 'Terms' }}</a>
            <a routerLink="/support">{{ langService.isRtl() ? 'الدعم الفني' : 'Support' }}</a>
            <a routerLink="/emergency-lookup">{{ langService.isRtl() ? 'طوارئ QR' : 'Emergency QR' }}</a>
          </div>
        </div>
      </footer>
    </div>
  `,
  styles: [`
    .pub-shell {
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      background: var(--color-bg-app, #F8FAFC);
      color: var(--color-text-main, #0F172A);
      font-family: var(--font-latin, 'Plus Jakarta Sans', sans-serif);
    }

    .pub-shell.rtl {
      direction: rtl;
      font-family: var(--font-arabic, 'Cairo', sans-serif);
    }

    .pub-header {
      position: sticky;
      top: 0;
      z-index: 50;
      background: rgba(255, 255, 255, 0.88);
      backdrop-filter: blur(14px);
      border-bottom: 1px solid var(--color-border-subtle, #E2E8F0);
    }

    :host-context([data-theme="dark"]) .pub-header,
    :host-context(.dark-theme) .pub-header {
      background: rgba(3, 27, 38, 0.9);
      border-color: rgba(5, 191, 219, 0.16);
    }

    .pub-header-inner {
      max-width: 1180px;
      margin: 0 auto;
      padding: 0.85rem 1.5rem;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      flex-wrap: wrap;
    }

    .pub-brand {
      display: flex;
      align-items: center;
      gap: 0.65rem;
      text-decoration: none;
    }

    .pub-logo {
      width: 34px;
      height: 34px;
      object-fit: contain;
    }

    .pub-brand-text {
      display: flex;
      flex-direction: column;
      line-height: 1.1;
    }

    .pub-ar {
      font-size: 1.15rem;
      font-weight: 800;
      color: var(--color-primary-dark, #0A4D68);
    }

    :host-context([data-theme="dark"]) .pub-ar,
    :host-context(.dark-theme) .pub-ar {
      color: #05BFDB;
    }

    .pub-en {
      font-size: 0.65rem;
      font-weight: 700;
      letter-spacing: 1.5px;
      color: var(--color-text-muted, #64748B);
    }

    .pub-actions {
      display: flex;
      align-items: center;
      gap: 0.65rem;
      flex-wrap: wrap;
    }

    .pub-home-btn, .pub-lang-btn, .pub-icon-btn {
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      height: 38px;
      padding: 0 0.9rem;
      border-radius: 9999px;
      border: 1px solid var(--color-border-subtle, #E2E8F0);
      background: var(--color-surface-card, #FFFFFF);
      color: var(--color-text-main, #0F172A);
      font-size: 0.84rem;
      font-weight: 700;
      text-decoration: none;
      cursor: pointer;
      transition: all 0.2s ease;
    }

    .pub-icon-btn {
      width: 38px;
      padding: 0;
      justify-content: center;
    }

    .pub-home-btn:hover, .pub-lang-btn:hover, .pub-icon-btn:hover {
      border-color: var(--color-primary-base, #088395);
      color: var(--color-primary-base, #088395);
    }

    :host-context([data-theme="dark"]) .pub-home-btn,
    :host-context([data-theme="dark"]) .pub-lang-btn,
    :host-context([data-theme="dark"]) .pub-icon-btn,
    :host-context(.dark-theme) .pub-home-btn,
    :host-context(.dark-theme) .pub-lang-btn,
    :host-context(.dark-theme) .pub-icon-btn {
      background: #082635;
      border-color: rgba(5, 191, 219, 0.22);
      color: #F8FAFC;
    }

    .pub-login-link {
      font-size: 0.88rem;
      font-weight: 700;
      color: var(--color-text-main, #0F172A);
      text-decoration: none;
      padding: 0 0.5rem;
    }

    .pub-primary-btn {
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      height: 38px;
      padding: 0 1.15rem;
      border-radius: 9999px;
      background: linear-gradient(135deg, #0A4D68, #088395);
      color: #FFFFFF;
      font-size: 0.86rem;
      font-weight: 800;
      text-decoration: none;
      box-shadow: 0 6px 16px rgba(8, 131, 149, 0.25);
    }

    .pub-hero {
      padding: 3.25rem 1.5rem 2.25rem;
      background: radial-gradient(circle at top right, rgba(8, 131, 149, 0.09), transparent 55%);
      border-bottom: 1px solid var(--color-border-subtle, #E2E8F0);
    }

    :host-context([data-theme="dark"]) .pub-hero,
    :host-context(.dark-theme) .pub-hero {
      border-color: rgba(5, 191, 219, 0.14);
    }

    .pub-hero-inner {
      max-width: 1120px;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }

    .pub-badge {
      display: inline-flex;
      align-items: center;
      gap: 0.45rem;
      width: fit-content;
      padding: 0.35rem 0.9rem;
      border-radius: 9999px;
      background: rgba(8, 131, 149, 0.1);
      color: var(--color-primary-base, #088395);
      font-size: 0.82rem;
      font-weight: 800;
    }

    .pub-hero h1 {
      margin: 0;
      font-size: clamp(1.75rem, 3vw, 2.5rem);
      font-weight: 900;
      color: var(--color-text-main, #0F172A);
    }

    .pub-hero p {
      margin: 0;
      max-width: 720px;
      font-size: 1.02rem;
      line-height: 1.7;
      color: var(--color-text-muted, #64748B);
    }

    .pub-content {
      flex: 1;
      max-width: 1120px;
      width: 100%;
      margin: 0 auto;
      padding: 2.5rem 1.5rem 3.5rem;
    }

    .pub-footer {
      border-top: 1px solid var(--color-border-subtle, #E2E8F0);
      background: var(--color-surface-card, #FFFFFF);
      padding: 1.5rem;
    }

    :host-context([data-theme="dark"]) .pub-footer,
    :host-context(.dark-theme) .pub-footer {
      background: #031B26;
      border-color: rgba(5, 191, 219, 0.14);
    }

    .pub-footer-inner {
      max-width: 1120px;
      margin: 0 auto;
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 1rem;
      font-size: 0.85rem;
      color: var(--color-text-muted, #64748B);
    }

    .pub-footer-links {
      display: flex;
      gap: 1.25rem;
      flex-wrap: wrap;
    }

    .pub-footer-links a {
      color: var(--color-text-muted, #64748B);
      text-decoration: none;
      font-weight: 700;
    }

    .pub-footer-links a:hover {
      color: var(--color-primary-base, #088395);
    }

    .pub-mobile-toggle,
    .pub-mobile-drawer {
      display: none;
    }

    @media (max-width: 768px) {
      .pub-header-inner {
        padding: 0.65rem 1rem;
        gap: 0.5rem;
        flex-wrap: nowrap;
      }

      .pub-brand {
        flex-shrink: 0;
      }

      .pub-ar {
        white-space: nowrap;
      }

      .pub-en {
        display: none;
      }

      .pub-desktop-only {
        display: none !important;
      }

      .pub-mobile-toggle {
        display: inline-flex;
      }

      .pub-mobile-drawer {
        display: flex;
        flex-direction: column;
        gap: 0.55rem;
        padding: 0.85rem 1rem 1rem;
        border-top: 1px solid var(--color-border-subtle, #E2E8F0);
        background: var(--color-surface-card, #FFFFFF);
      }

      :host-context([data-theme="dark"]) .pub-mobile-drawer,
      :host-context(.dark-theme) .pub-mobile-drawer {
        background: #082635;
        border-color: rgba(5, 191, 219, 0.16);
      }

      .pub-drawer-link {
        display: flex;
        align-items: center;
        gap: 0.55rem;
        padding: 0.65rem 0.85rem;
        border-radius: 12px;
        text-decoration: none;
        color: var(--color-text-main, #0F172A);
        font-weight: 700;
        font-size: 0.92rem;
        border: 1px solid var(--color-border-subtle, #E2E8F0);
      }

      .pub-drawer-cta {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 0.5rem;
        padding: 0.72rem 1rem;
        border-radius: 9999px;
        background: linear-gradient(135deg, #0A4D68, #088395);
        color: #FFFFFF;
        text-decoration: none;
        font-weight: 800;
        font-size: 0.92rem;
      }

      .pub-actions {
        gap: 0.4rem;
        flex-wrap: nowrap;
      }

      .pub-icon-btn {
        width: 36px;
        height: 36px;
      }

      .pub-lang-btn {
        height: 36px;
        padding: 0 0.65rem;
        font-size: 0.78rem;
      }

      .pub-hero {
        padding: 2rem 1rem 1.5rem;
      }

      .pub-content {
        padding: 1.75rem 1rem 2.5rem;
      }

      .pub-footer-inner {
        justify-content: center;
        text-align: center;
      }
    }

    @media (max-width: 480px) {
      .pub-ar {
        font-size: 1rem;
      }

      .pub-lang-btn {
        width: 36px;
        padding: 0;
        justify-content: center;

        span:last-child {
          display: none;
        }
      }
    }
  `]
})
export class PublicPageShellComponent {
  authService = inject(AuthService);
  langService = inject(LanguageService);
  themeService = inject(ThemeService);

  badgeIcon = input.required<string>();
  badgeText = input.required<string>();
  title = input.required<string>();
  subtitle = input.required<string>();
  isMobileMenuOpen = signal<boolean>(false);
}
