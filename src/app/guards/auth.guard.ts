import { inject, Injector, runInInjectionContext } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Auth, authState } from '@angular/fire/auth';
import { map, take } from 'rxjs';

export const authGuard: CanActivateFn = (route, state) => {
  const router = inject(Router);
  const auth = inject(Auth);
  const injector = inject(Injector);

  return runInInjectionContext(injector, () => 
    authState(auth).pipe(
      take(1), // Esperar al primer valor emitido por Firebase
      map(user => {
        if (!user) {
          router.navigate(['/login']);
          return false;
        }
        return true;
      })
    )
  );
};
