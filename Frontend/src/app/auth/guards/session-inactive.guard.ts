import { CanMatchFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { catchError, map, of } from 'rxjs';
import { AuthService } from '../services/auth.service';

export const sessionInactiveGuard: CanMatchFn = () => {

  const authService = inject(AuthService);
  const router = inject(Router);

  return authService.me().pipe(

    map(res => {
      return res.success
        ? router.createUrlTree(['/main'])
        : true;
    }),

    catchError(() => of(true))

  );
};