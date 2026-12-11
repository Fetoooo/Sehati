import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ThemeService } from './core/services/theme.service';
import { LanguageService } from './core/services/language.service';
import { ToastService, ToastType } from './core/services/toast.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet],
  template: `
    <router-outlet></router-outlet>

    @if (toastService.toasts().length > 0) {
      <div class="sehati-toast-stack" [class.rtl]="langService.isRtl()" role="status" aria-live="polite">
        @for (toast of toastService.toasts(); track toast.id) {
          <div class="sehati-toast" [class]="'sehati-toast toast-' + toast.type">
            <div class="toast-icon-wrap">
              <span class="material-symbols-outlined">{{ getIcon(toast.type) }}</span>
            </div>
            <div class="toast-content">
              <span class="toast-title">
                {{ toast.title || (langService.isRtl() ? 'منظومة صِحّتي' : 'Sehati Platform') }}
              </span>
              <p class="toast-msg">{{ toast.message }}</p>
            </div>
            <button
              type="button"
              class="toast-close"
              (click)="toastService.dismiss(toast.id)"
              [attr.aria-label]="langService.isRtl() ? 'إغلاق' : 'Dismiss'"
            >
              <span class="material-symbols-outlined">close</span>
            </button>
          </div>
        }
      </div>
    }
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  styles: [`
    .sehati-toast-stack {
      position: fixed;
      bottom: 1.5rem;
      right: 1.5rem;
      z-index: 9999;
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
      max-width: 400px;
      width: calc(100vw - 2rem);
      pointer-events: none;

      &.rtl {
        right: auto;
        left: 1.5rem;
        direction: rtl;
        text-align: right;
      }
    }

    .sehati-toast {
      pointer-events: auto;
      display: flex;
      align-items: flex-start;
      gap: 0.75rem;
      padding: 0.9rem 1rem;
      border-radius: 16px;
      background: var(--color-surface-card, #FFFFFF);
      border: 1px solid var(--color-border-subtle, #E2E8F0);
      box-shadow: 0 14px 36px rgba(10, 77, 104, 0.18);
      animation: toastSlideIn 0.24s cubic-bezier(0.16, 1, 0.3, 1);

      &.toast-success { border-inline-start: 4px solid #10B981; .toast-icon-wrap { background: rgba(16, 185, 129, 0.12); color: #059669; } }
      &.toast-info    { border-inline-start: 4px solid #088395; .toast-icon-wrap { background: rgba(8, 131, 149, 0.12); color: #088395; } }
      &.toast-warning { border-inline-start: 4px solid #D97706; .toast-icon-wrap { background: rgba(217, 119, 6, 0.12); color: #D97706; } }
      &.toast-error   { border-inline-start: 4px solid #DC2626; .toast-icon-wrap { background: rgba(220, 38, 38, 0.12); color: #DC2626; } }
    }

    .toast-icon-wrap {
      width: 34px;
      height: 34px;
      border-radius: 10px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;

      .material-symbols-outlined { font-size: 1.2rem; }
    }

    .toast-content {
      flex: 1;
      min-width: 0;

      .toast-title {
        display: block;
        font-size: 0.74rem;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 0.03em;
        color: var(--color-text-muted, #64748B);
        margin-bottom: 0.15rem;
      }

      .toast-msg {
        margin: 0;
        font-size: 0.88rem;
        font-weight: 600;
        color: var(--color-text-main, #0F172A);
        line-height: 1.45;
      }
    }

    .toast-close {
      background: transparent;
      border: none;
      color: var(--color-text-muted, #64748B);
      cursor: pointer;
      padding: 0.2rem;
      border-radius: 8px;
      display: inline-flex;
      align-items: center;
      justify-content: center;

      .material-symbols-outlined { font-size: 1.05rem; }
      &:hover { background: rgba(148, 163, 184, 0.14); color: var(--color-text-main, #0F172A); }
    }

    @keyframes toastSlideIn {
      from { opacity: 0; transform: translateY(10px) scale(0.97); }
      to   { opacity: 1; transform: translateY(0) scale(1); }
    }

    @media (max-width: 480px) {
      .sehati-toast-stack,
      .sehati-toast-stack.rtl {
        left: 0.75rem;
        right: 0.75rem;
        bottom: 0.75rem;
        width: auto;
        max-width: none;
      }
    }
  `]
})
export class AppComponent {
  title = 'Sehati';
  public themeService = inject(ThemeService);
  public langService = inject(LanguageService);
  public toastService = inject(ToastService);

  getIcon(type: ToastType): string {
    switch (type) {
      case 'success': return 'check_circle';
      case 'warning': return 'warning';
      case 'error': return 'error';
      default: return 'notifications_active';
    }
  }
}
