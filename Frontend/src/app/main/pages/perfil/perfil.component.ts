import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';

import { AuthService } from '../../../auth/services/auth.service';
import { Usuario } from '../../../auth/interfaces/user-res';

@Component({
  selector: 'app-perfil',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './perfil.component.html',
  styleUrl: './perfil.component.css'
})
export class PerfilComponent implements OnInit {

  private authService = inject(AuthService);
  private router = inject(Router);

  usuario: Usuario | null = null;

  cargando: boolean = false;
  errorPerfil: string = '';

  ngOnInit(): void {
    this.cargarPerfil();
  }

  cargarPerfil(): void {

    this.cargando = true;
    this.errorPerfil = '';

    this.authService.me()
      .pipe(
        finalize(() => {
          this.cargando = false;
        })
      )
      .subscribe({

        next: (res) => {

          if (!res.success || !res.usuario) {
            this.router.navigate(['/auth/login']);
            return;
          }

          if (res.usuario.RequiereCambioPassword !== false) {
            this.router.navigate(['/cambiar-password']);
            return;
          }

          this.usuario = res.usuario;

        },

        error: (err) => {

          this.usuario = null;

          if (err.status === 401) {
            this.router.navigate(['/auth/login']);
            return;
          }

          this.errorPerfil =
            'No fue posible consultar la información del perfil.';

        }

      });

  }

  get nombreCompleto(): string {

    if (!this.usuario) return '';

    return [
      this.usuario.Nombres,
      this.usuario.ApellidoPaterno,
      this.usuario.ApellidoMaterno
    ].filter(Boolean).join(' ');

  }

  get nombreRol(): string {

    switch (this.usuario?.RolId) {

      case 1:
        return 'Administrador';

      case 2:
        return 'Director';

      case 3:
        return 'Gerente';

      default:
        return 'Rol no reconocido';

    }

  }

}