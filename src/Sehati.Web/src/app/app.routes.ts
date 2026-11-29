import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';
import { UserRole } from './core/models/auth.models';
import { AuthLayoutComponent } from './layouts/auth-layout/auth-layout.component';
import { MainLayoutComponent } from './layouts/main-layout/main-layout.component';
import { LandingComponent } from './features/landing/landing.component';

export const routes: Routes = [
  {
    path: '',
    component: LandingComponent,
    pathMatch: 'full',
    title: 'Sehati - Unified Digital Health Platform | صِحّتي'
  },
  {
    path: 'auth',
    component: AuthLayoutComponent,
    children: [
      {
        path: 'login',
        loadComponent: () => import('./features/auth/login/login.component').then(m => m.LoginComponent),
        title: 'Sehati - Login | تسجيل الدخول'
      },
      {
        path: 'register',
        loadComponent: () => import('./features/auth/register/register.component').then(m => m.RegisterComponent),
        title: 'Sehati - Register | إنشاء حساب'
      },
      { path: '', redirectTo: 'login', pathMatch: 'full' }
    ]
  },
  {
    path: 'emergency-public/:id',
    loadComponent: () => import('./features/patient/emergency-card/emergency-card.component').then(m => m.EmergencyCardComponent),
    title: 'Sehati - Emergency Medical Profile'
  },
  {
    path: '',
    component: MainLayoutComponent,
    canActivate: [authGuard],
    children: [
      {
        path: 'dashboard',
        loadComponent: () => import('./features/dashboard/dashboard.component').then(m => m.DashboardComponent),
        title: 'Sehati - Dashboard'
      },
      {
        path: 'passport',
        loadComponent: () => import('./features/patient/passport/passport.component').then(m => m.PassportComponent),
        title: 'Sehati - Medical Passport'
      },
      {
        path: 'appointments',
        loadComponent: () => import('./features/appointments/appointments.component').then(m => m.AppointmentsComponent),
        title: 'Sehati - Appointments & Scheduling'
      },
      {
        path: 'consent',
        loadComponent: () => import('./features/patient/consent/consent.component').then(m => m.ConsentComponent),
        title: 'Sehati - Consent & Permissions'
      },
      {
        path: 'emergency',
        loadComponent: () => import('./features/patient/emergency-card/emergency-card.component').then(m => m.EmergencyCardComponent),
        title: 'Sehati - Emergency Card'
      },
      {
        path: 'doctor/queue',
        loadComponent: () => import('./features/doctor/doctor-queue/doctor-queue.component').then(m => m.DoctorQueueComponent),
        canActivate: [roleGuard],
        data: { roles: [UserRole.Doctor, UserRole.Receptionist, UserRole.ClinicAdmin, UserRole.SystemAdmin] },
        title: 'Sehati - Doctor Patient Queue'
      },
      {
        path: 'doctor/encounter',
        loadComponent: () => import('./features/doctor/encounter-builder/encounter-builder.component').then(m => m.EncounterBuilderComponent),
        canActivate: [roleGuard],
        data: { roles: [UserRole.Doctor, UserRole.ClinicAdmin, UserRole.SystemAdmin] },
        title: 'Sehati - Clinical Encounter & Rx'
      },
      {
        path: 'doctor/encounter/:id',
        loadComponent: () => import('./features/doctor/encounter-builder/encounter-builder.component').then(m => m.EncounterBuilderComponent),
        canActivate: [roleGuard],
        data: { roles: [UserRole.Doctor, UserRole.ClinicAdmin, UserRole.SystemAdmin] },
        title: 'Sehati - Clinical Encounter & Rx'
      },
      {
        path: 'receptionist',
        loadComponent: () => import('./features/receptionist/receptionist-desk/receptionist-desk.component').then(m => m.ReceptionistDeskComponent),
        canActivate: [roleGuard],
        data: { roles: [UserRole.Receptionist, UserRole.ClinicAdmin, UserRole.SystemAdmin] },
        title: 'Sehati - Receptionist Desk'
      },
      {
        path: 'clinic/admin',
        loadComponent: () => import('./features/clinic/clinic-admin/clinic-admin.component').then(m => m.ClinicAdminComponent),
        canActivate: [roleGuard],
        data: { roles: [UserRole.ClinicAdmin, UserRole.SystemAdmin] },
        title: 'Sehati - Clinic Administration'
      },
      {
        path: 'admin/audit',
        loadComponent: () => import('./features/admin/audit-logs/audit-logs.component').then(m => m.AuditLogsComponent),
        canActivate: [roleGuard],
        data: { roles: [UserRole.SystemAdmin, UserRole.ClinicAdmin] },
        title: 'Sehati - Security Audit Trail'
      }
    ]
  },
  {
    path: 'preview',
    loadComponent: () => import('./features/preview/preview.component').then(m => m.PreviewComponent),
    title: 'Sehati - Architecture & UI Showcase'
  },
  {
    path: '**',
    redirectTo: ''
  }
];
