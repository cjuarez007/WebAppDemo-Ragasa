import { CanMatchFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { catchError, map, of } from 'rxjs';
import { AuthService } from '../services/auth.service';

export const roleGuard: CanMatchFn = (route) => {

  const authService = inject(AuthService);
  const router = inject(Router);

  const rolesPermitidos: number[] =
    route.data?.['roles'] ?? [];

  return authService.me().pipe(

    map(res => {

      if (!res.success || !res.usuario) {
        return router.createUrlTree(['/auth/login']);
      }

      if (rolesPermitidos.includes(res.usuario.RolId)) {
        return true;
      }

      return router.createUrlTree(['/main/Panel-Carga']);

    }),

    catchError(() => {
      return of(router.createUrlTree(['/auth/login']));
    })

  );
};