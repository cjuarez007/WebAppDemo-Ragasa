import { Component, OnInit, inject, isDevMode } from '@angular/core';
import { Router } from '@angular/router';
import { MenuItem } from 'primeng/api';
import { MenubarModule } from 'primeng/menubar';

import { AuthService } from '../../../auth/services/auth.service';
import { HttpErrorResponse } from '@angular/common/http';

@Component({
  selector: 'app-menu',
  templateUrl: './menu.component.html',
  styleUrl: './menu.component.css'
})
export class MenuComponent implements OnInit {
    items: MenuItem[] | undefined;    
    private router = inject(Router);
    private authService = inject(AuthService);

public logout(): void {

  this.authService.logout().subscribe({

    next: () => {
      this.finalizarSesionLocal();
    },

    error: (err: HttpErrorResponse) => {

      if (err.status === 401) {
        this.finalizarSesionLocal();
      } else {
        alert(
          'No fue posible confirmar el cierre de sesión. Inténtalo nuevamente.'
        );
      }

    }

  });

}

private finalizarSesionLocal(): void {
  localStorage.removeItem('user');
  this.router.navigate(['/auth/login']);
}

ngOnInit(): void {

  const cerrarSesion: MenuItem = {
    label: 'Finalizar Sesión',
    icon: 'pi pi-sign-out',
    command: () => this.logout()
  };

  this.items = [cerrarSesion];

  this.authService.me().subscribe({

    next: (res) => {

      if (!res.success || !res.usuario) {
        return;
      }

      const rol = res.usuario.RolId;

      const opciones: MenuItem[] = [];

      // Opciones existentes de los tres roles
      if ([1, 2, 3].includes(rol)) {

        opciones.push({
          label: 'Panel de Carga',
          icon: 'pi pi-file-arrow-up',
          routerLink: ['/main/Panel-Carga']
        });

        opciones.push({
          label: 'Panel de Incrementos',
          icon: 'pi pi-file-edit',
          routerLink: ['/main/Panel-Incrementos']
        });

      }

      // Opciones exclusivas del administrador
      if (rol === 1 && isDevMode()) {

        opciones.push({
          label: 'Administración (Vista previa)',
          icon: 'pi pi-users',
          routerLink: ['/main/admin-preview/usuarios']
        });

      }

      // Perfil personal disponible para los tres roles
if ([1, 2, 3].includes(rol)) {

  opciones.push({
    label: 'Mi perfil',
    icon: 'pi pi-user',
    routerLink: ['/main/perfil']
  });

}

      opciones.push(cerrarSesion);

      this.items = opciones;

    },

    error: () => {
      this.items = [cerrarSesion];
    }

  });

}
}
