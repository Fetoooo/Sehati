import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { UserRole, resolveRoleHomeRoute } from '../models/auth.models';

export const roleGuard: CanActivateFn = (route) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  const allowedRoles = route.data?.['roles'] as UserRole[] | undefined;

  if (!allowedRoles || allowedRoles.length === 0) {
    return true;
  }

  if (authService.isAuthenticated() && authService.hasRole(...allowedRoles)) {
    return true;
  }

  const currentRole = typeof authService.userRole === 'function' ? authService.userRole() : null;
  router.navigate([resolveRoleHomeRoute(currentRole)]);
  return false;
};

