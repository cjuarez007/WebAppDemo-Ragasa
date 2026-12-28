import { CanMatchFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { catchError, map, of } from 'rxjs';
import { AuthService } from '../services/auth.service';

export const sessionActiveGuard: CanMatchFn = (route) => {

  const authService = inject(AuthService);
  const router = inject(Router);

  return authService.me().pipe(

    map(res => {

      if (!res.success || !res.usuario) {
        return router.createUrlTree(['/auth/login']);
      }

      if (
        route.path === 'main' &&
        res.usuario.RequiereCambioPassword !== false
      ) {
        return router.createUrlTree(['/cambiar-password']);
      }

      return true;

    }),

    catchError(() =>
      of(router.createUrlTree(['/auth/login']))
    )

  );
};