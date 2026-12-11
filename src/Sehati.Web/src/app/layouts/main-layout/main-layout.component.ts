import {
  Component,
  ElementRef,
  HostListener,
  computed,
  inject,
  signal,
  ChangeDetectionStrategy
} from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ThemeService } from '../../core/services/theme.service';
import { LanguageService } from '../../core/services/language.service';
import { UserRole } from '../../core/models/auth.models';

interface RoleNavItem {
  labelAr: string;
  labelEn: string;
  icon: string;
  route: string;
  roles: string[];
  exact?: boolean;
}

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="app-shell" [class.rtl]="langService.isRtl()">
      <!-- Ultra-Slim Single Top Bar (Full-Width Workspace Layout) -->
      <header class="portal-topbar">
        <div class="topbar-inner">
          <!-- Brand & Role Context -->
          <div class="topbar-start">
            <button
              type="button"
              class="mobile-nav-btn"
              (click)="toggleMobileNav($event)"
              [attr.aria-label]="langService.isRtl() ? 'القائمة' : 'Menu'"
            >
              <span class="material-symbols-outlined">{{ isMobileNavOpen() ? 'close' : 'menu' }}</span>
            </button>

            <a routerLink="/" class="portal-brand" [title]="langService.isRtl() ? 'الصفحة الرئيسية' : 'Sehati Main Page'">
              <img src="/sehati_logo.png" alt="Sehati" class="brand-logo" />
              <div class="brand-copy">
                <span class="brand-name">{{ langService.isRtl() ? 'صِحّتي' : 'SEHATI' }}</span>
                <span class="brand-role-tag">{{ roleDisplayLabel() }}</span>
              </div>
            </a>
          </div>

          <!-- Center Role-Only Horizontal Navigation -->
          <nav class="topbar-nav" aria-label="Workspace navigation">
            @for (item of visibleNavItems(); track item.route) {
              <a
                [routerLink]="item.route"
                routerLinkActive="active"
                [routerLinkActiveOptions]="{ exact: !!item.exact }"
                class="top-nav-pill"
              >
                <span class="material-symbols-outlined nav-ico">{{ item.icon }}</span>
                <span>{{ langService.isRtl() ? item.labelAr : item.labelEn }}</span>
              </a>
            }
          </nav>

          <!-- End: Single Consolidated Account & Preferences Menu -->
          <div class="topbar-end">
            <div class="account-menu-wrap" [class.open]="isAccountMenuOpen()">
              <button
                type="button"
                class="account-trigger-btn"
                (click)="toggleAccountMenu($event)"
                [attr.aria-expanded]="isAccountMenuOpen()"
              >
                <span class="avatar-dot">{{ userInitials() }}</span>
                <span class="trigger-name">{{ user()?.fullName || 'Account' }}</span>
                <span class="material-symbols-outlined chevron-ico">expand_more</span>
              </button>

              @if (isAccountMenuOpen()) {
                <div class="account-dropdown" (click)="$event.stopPropagation()">
                  <div class="dropdown-user-card">
                    <div class="avatar-dot lg">{{ userInitials() }}</div>
                    <div class="dropdown-user-meta">
                      <strong>{{ user()?.fullName || 'User' }}</strong>
                      <span>{{ roleDisplayLabel() }}</span>
                      @if (user()?.unifiedPatientId && isPatientRole()) {
                        <code dir="ltr">{{ user()?.unifiedPatientId }}</code>
                      }
                    </div>
                  </div>

                  <div class="dropdown-sep"></div>

                  <a routerLink="/" class="dropdown-action" (click)="closeAllMenus()">
                    <span class="material-symbols-outlined">home</span>
                    <span>{{ langService.isRtl() ? 'الصفحة الرئيسية للمنصة' : 'Main Landing Page' }}</span>
                  </a>

                  <button type="button" class="dropdown-action" (click)="themeService.toggleTheme()">
                    <span class="material-symbols-outlined">{{ themeService.isDark() ? 'light_mode' : 'dark_mode' }}</span>
                    <span>{{ themeService.isDark()
                      ? (langService.isRtl() ? 'تفعيل الوضع الفاتح' : 'Switch to Light Mode')
                      : (langService.isRtl() ? 'تفعيل الوضع الليلي' : 'Switch to Dark Mode') }}</span>
                  </button>

                  <button type="button" class="dropdown-action" (click)="langService.toggleLanguage()">
                    <span class="material-symbols-outlined">translate</span>
                    <span>{{ langService.currentLang() === 'en' ? 'التحويل للعربية' : 'Switch to English' }}</span>
                  </button>

                  <div class="dropdown-sep"></div>

                  <button type="button" class="dropdown-action danger" (click)="logout()">
                    <span class="material-symbols-outlined">logout</span>
                    <span>{{ langService.t('logout') }}</span>
                  </button>
                </div>
              }
            </div>
          </div>
        </div>

        <!-- Mobile Slide-Down Drawer -->
        @if (isMobileNavOpen()) {
          <div class="mobile-nav-drawer" (click)="$event.stopPropagation()">
            @for (item of visibleNavItems(); track item.route) {
              <a
                [routerLink]="item.route"
                routerLinkActive="active"
                [routerLinkActiveOptions]="{ exact: !!item.exact }"
                class="mobile-drawer-link"
                (click)="closeAllMenus()"
              >
                <span class="material-symbols-outlined">{{ item.icon }}</span>
                <span>{{ langService.isRtl() ? item.labelAr : item.labelEn }}</span>
              </a>
            }
          </div>
        }
      </header>

      <!-- Full-Width Content Workspace -->
      <main class="workspace-main">
        <div class="workspace-container">
          <router-outlet></router-outlet>
        </div>
      </main>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  styles: [`
    .app-shell {
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      background-color: var(--color-bg-app);

      &.rtl {
        direction: rtl;
        text-align: right;
      }
    }

    .portal-topbar {
      position: sticky;
      top: 0;
      z-index: 900;
      background: rgba(255, 255, 255, 0.92);
      backdrop-filter: blur(14px);
      -webkit-backdrop-filter: blur(14px);
      border-bottom: 1px solid var(--color-border-subtle);
      box-shadow: 0 2px 12px rgba(10, 77, 104, 0.05);
    }

    :host-context([data-theme="dark"]) .portal-topbar,
    :host-context(.dark-theme) .portal-topbar {
      background: rgba(11, 29, 42, 0.92);
    }

    .topbar-inner {
      max-width: 1440px;
      margin: 0 auto;
      height: 64px;
      padding: 0 1.5rem;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
    }

    .topbar-start {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      flex-shrink: 0;
    }

    .mobile-nav-btn {
      display: none;
      width: 38px;
      height: 38px;
      border-radius: 10px;
      border: 1px solid var(--color-border-subtle);
      background: var(--color-surface-card);
      color: var(--color-text-main);
      align-items: center;
      justify-content: center;
      cursor: pointer;
    }

    .portal-brand {
      display: flex;
      align-items: center;
      gap: 0.65rem;
      text-decoration: none;

      .brand-logo {
        width: 36px;
        height: 36px;
        border-radius: 10px;
        object-fit: contain;
        background: #FFFFFF;
        padding: 2px;
        border: 1px solid var(--color-border-subtle);
      }

      .brand-copy {
        display: flex;
        flex-direction: column;
        line-height: 1.15;

        .brand-name {
          font-size: 1.05rem;
          font-weight: 900;
          color: var(--color-text-brand);
        }

        .brand-role-tag {
          font-size: 0.7rem;
          font-weight: 800;
          color: var(--color-primary-base);
          letter-spacing: 0.02em;
        }
      }
    }

    /* Center Role-Only Nav Pills */
    .topbar-nav {
      display: flex;
      align-items: center;
      gap: 0.35rem;
      overflow-x: auto;
      scrollbar-width: none;
      padding: 0.25rem;
      background: var(--color-surface-tint);
      border: 1px solid var(--color-border-subtle);
      border-radius: 9999px;

      &::-webkit-scrollbar {
        display: none;
      }
    }

    .top-nav-pill {
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      height: 36px;
      padding: 0 0.9rem;
      border-radius: 9999px;
      color: var(--color-text-muted);
      text-decoration: none;
      font-size: 0.85rem;
      font-weight: 700;
      white-space: nowrap;
      transition: all 0.2s ease;

      .nav-ico {
        font-size: 1.05rem;
      }

      &:hover {
        color: var(--color-primary-base);
        background: rgba(8, 131, 149, 0.08);
      }

      &.active {
        background: linear-gradient(135deg, var(--color-primary-base), var(--color-primary-dark));
        color: #FFFFFF;
        box-shadow: 0 4px 12px rgba(8, 131, 149, 0.26);
      }
    }

    /* Single Account Menu */
    .topbar-end {
      flex-shrink: 0;
    }

    .account-menu-wrap {
      position: relative;
    }

    .account-trigger-btn {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      height: 38px;
      padding: 0 0.75rem 0 0.4rem;
      border-radius: 9999px;
      background: var(--color-surface-card);
      border: 1px solid var(--color-border-subtle);
      color: var(--color-text-main);
      font-size: 0.85rem;
      font-weight: 700;
      cursor: pointer;
      transition: all 0.2s ease;

      &:hover {
        border-color: var(--color-primary-base);
      }
    }

    .app-shell.rtl .account-trigger-btn {
      padding: 0 0.4rem 0 0.75rem;
    }

    .avatar-dot {
      width: 28px;
      height: 28px;
      border-radius: 50%;
      background: linear-gradient(135deg, var(--color-primary-base), var(--color-primary-dark));
      color: #FFFFFF;
      font-size: 0.75rem;
      font-weight: 800;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;

      &.lg {
        width: 38px;
        height: 38px;
        font-size: 0.9rem;
      }
    }

    .trigger-name {
      max-width: 135px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .chevron-ico {
      font-size: 1.05rem;
      color: var(--color-text-muted);
      transition: transform 0.2s ease;
    }

    .account-menu-wrap.open .chevron-ico {
      transform: rotate(180deg);
    }

    .account-dropdown {
      position: absolute;
      top: calc(100% + 0.55rem);
      right: 0;
      width: 260px;
      max-width: calc(100vw - 1.5rem);
      padding: 0.6rem;
      border-radius: 16px;
      background: var(--color-surface-card);
      border: 1px solid var(--color-border-subtle);
      box-shadow: 0 18px 42px rgba(10, 77, 104, 0.16);
      z-index: 1000;
      display: flex;
      flex-direction: column;
      gap: 0.2rem;
    }

    .app-shell.rtl .account-dropdown {
      right: auto;
      left: 0;
    }

    .dropdown-user-card {
      display: flex;
      align-items: center;
      gap: 0.7rem;
      padding: 0.55rem 0.6rem;
    }

    .dropdown-user-meta {
      display: flex;
      flex-direction: column;
      gap: 0.1rem;
      min-width: 0;

      strong {
        font-size: 0.9rem;
        font-weight: 800;
        color: var(--color-text-main);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      span {
        font-size: 0.76rem;
        font-weight: 700;
        color: var(--color-primary-base);
      }

      code {
        font-size: 0.74rem;
        color: var(--color-text-muted);
      }
    }

    .dropdown-sep {
      height: 1px;
      background: var(--color-border-subtle);
      margin: 0.25rem 0.4rem;
    }

    .dropdown-action {
      width: 100%;
      display: flex;
      align-items: center;
      gap: 0.65rem;
      padding: 0.6rem 0.7rem;
      border-radius: 10px;
      border: none;
      background: transparent;
      color: var(--color-text-main);
      font-size: 0.85rem;
      font-weight: 700;
      text-decoration: none;
      text-align: inherit;
      cursor: pointer;
      transition: background 0.15s ease;

      .material-symbols-outlined {
        font-size: 1.15rem;
        color: var(--color-text-muted);
      }

      &:hover {
        background: var(--color-surface-tint);
        color: var(--color-primary-base);

        .material-symbols-outlined {
          color: var(--color-primary-base);
        }
      }

      &.danger {
        color: #DC2626;
        .material-symbols-outlined { color: #DC2626; }
        &:hover { background: rgba(220, 38, 38, 0.08); }
      }
    }

    .mobile-nav-drawer {
      display: none;
      padding: 0.75rem 1.25rem 1rem;
      border-top: 1px solid var(--color-border-subtle);
      background: var(--color-surface-card);
      flex-direction: column;
      gap: 0.35rem;
    }

    .mobile-drawer-link {
      display: flex;
      align-items: center;
      gap: 0.65rem;
      padding: 0.7rem 0.9rem;
      border-radius: 12px;
      text-decoration: none;
      color: var(--color-text-main);
      font-size: 0.9rem;
      font-weight: 700;

      &.active {
        background: linear-gradient(135deg, var(--color-primary-base), var(--color-primary-dark));
        color: #FFFFFF;
      }
    }

    /* Full-Width Workspace Content */
    .workspace-main {
      flex: 1;
      width: 100%;
      min-width: 0;
      padding: 1.5rem;
    }

    .workspace-container {
      max-width: 1380px;
      margin: 0 auto;
      width: 100%;
      min-width: 0;
    }

    @media (max-width: 960px) {
      .mobile-nav-btn {
        display: inline-flex;
      }

      .topbar-nav {
        display: none;
      }

      .mobile-nav-drawer {
        display: flex;
      }
    }

    @media (max-width: 600px) {
      .topbar-inner {
        padding: 0 0.85rem;
        height: 58px;
        gap: 0.5rem;
      }

      .portal-brand .brand-logo {
        width: 32px;
        height: 32px;
      }

      .brand-role-tag {
        font-size: 0.65rem;
      }

      .trigger-name {
        display: none;
      }

      .account-trigger-btn {
        padding: 0 0.45rem;
      }

      .workspace-main {
        padding: 0.9rem;
      }
    }
  `]
})
export class MainLayoutComponent {
  private authService = inject(AuthService);
  private elementRef = inject(ElementRef);
  public themeService = inject(ThemeService);
  public langService = inject(LanguageService);

  public user = this.authService.currentUser;
  public userRole = this.authService.userRole;

  public isMobileNavOpen = signal<boolean>(false);
  public isAccountMenuOpen = signal<boolean>(false);

  private readonly allRoleNavItems: RoleNavItem[] = [
    // Patient-only navigation
    { labelAr: 'الرئيسية', labelEn: 'Dashboard', icon: 'dashboard', route: '/dashboard', roles: [UserRole.Patient], exact: true },
    { labelAr: 'الجواز الطبي', labelEn: 'Passport', icon: 'medical_information', route: '/passport', roles: [UserRole.Patient] },
    { labelAr: 'المواعيد', labelEn: 'Appointments', icon: 'calendar_month', route: '/appointments', roles: [UserRole.Patient] },
    { labelAr: 'الأذونات', labelEn: 'Consent', icon: 'shield_lock', route: '/consent', roles: [UserRole.Patient] },
    { labelAr: 'الطوارئ QR', labelEn: 'Emergency QR', icon: 'emergency', route: '/emergency', roles: [UserRole.Patient] },

    // Doctor-only navigation
    { labelAr: 'طابور المرضى', labelEn: 'Patient Queue', icon: 'reduce_capacity', route: '/doctor/queue', roles: [UserRole.Doctor] },
    { labelAr: 'غرفة الكشف والروشتة', labelEn: 'Encounter & Rx', icon: 'stethoscope', route: '/doctor/encounter', roles: [UserRole.Doctor] },

    // Receptionist-only navigation
    { labelAr: 'مكتب الاستقبال', labelEn: 'Reception Desk', icon: 'desk', route: '/receptionist', roles: [UserRole.Receptionist] },
    { labelAr: 'الطابور اليومي', labelEn: 'Daily Queue', icon: 'reduce_capacity', route: '/doctor/queue', roles: [UserRole.Receptionist] },

    // ClinicAdmin & SystemAdmin navigation
    { labelAr: 'إدارة العيادة', labelEn: 'Clinic Admin', icon: 'domain', route: '/clinic/admin', roles: [UserRole.ClinicAdmin, UserRole.SystemAdmin] },
    { labelAr: 'سجل العمليات الأمني', labelEn: 'Audit Trail', icon: 'policy', route: '/admin/audit', roles: [UserRole.SystemAdmin, UserRole.ClinicAdmin] }
  ];

  public visibleNavItems = computed(() => {
    const role = this.userRole() || UserRole.Patient;
    return this.allRoleNavItems.filter((item) => item.roles.includes(role));
  });

  public isPatientRole = computed(() => {
    const role = this.userRole();
    return !role || role === UserRole.Patient;
  });

  public roleDisplayLabel = computed(() => {
    const role = this.userRole() || UserRole.Patient;
    if (!this.langService.isRtl()) {
      return role === UserRole.ClinicAdmin
        ? 'Clinic Admin'
        : role === UserRole.SystemAdmin
          ? 'System Admin'
          : role;
    }
    switch (role) {
      case UserRole.Doctor:
        return 'بوابة الطبيب';
      case UserRole.Receptionist:
        return 'بوابة الاستقبال';
      case UserRole.ClinicAdmin:
        return 'إدارة العيادة';
      case UserRole.SystemAdmin:
        return 'إدارة المنظومة';
      case UserRole.Patient:
      default:
        return 'بوابة المريض';
    }
  });

  public userInitials = computed(() => {
    const name = this.user()?.fullName;
    if (!name) return 'U';
    const parts = name.trim().split(/\s+/);
    return parts.length >= 2
      ? (parts[0][0] + parts[1][0]).toUpperCase()
      : name.slice(0, 2).toUpperCase();
  });

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event): void {
    if (!this.elementRef.nativeElement.contains(event.target)) {
      this.closeAllMenus();
    } else if (this.isAccountMenuOpen() || this.isMobileNavOpen()) {
      const target = event.target as HTMLElement;
      if (!target.closest('.account-menu-wrap')) {
        this.isAccountMenuOpen.set(false);
      }
      if (!target.closest('.mobile-nav-btn') && !target.closest('.mobile-nav-drawer')) {
        this.isMobileNavOpen.set(false);
      }
    }
  }

  public toggleMobileNav(event: Event): void {
    event.stopPropagation();
    this.isAccountMenuOpen.set(false);
    this.isMobileNavOpen.update((open) => !open);
  }

  public toggleAccountMenu(event: Event): void {
    event.stopPropagation();
    this.isMobileNavOpen.set(false);
    this.isAccountMenuOpen.update((open) => !open);
  }

  public closeAllMenus(): void {
    this.isMobileNavOpen.set(false);
    this.isAccountMenuOpen.set(false);
  }

  public logout(): void {
    this.closeAllMenus();
    this.authService.logout();
  }
}
