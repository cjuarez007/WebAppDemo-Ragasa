import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  Validators,
  ReactiveFormsModule
} from '@angular/forms';

import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { finalize } from 'rxjs';

@Component({
  selector: 'app-cambiar-password',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule
  ],
  templateUrl: './cambiar-password.component.html',
  styleUrl: './cambiar-password.component.css'
})
export class CambiarPasswordComponent implements OnInit {
  cambioVoluntario: boolean = false;

  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);

  errorMensaje: string = '';
  guardando: boolean = false;

  // Control de visibilidad de las contraseñas
  mostrarPasswordActual: boolean = false;
  mostrarNuevaPassword: boolean = false;
  mostrarConfirmarPassword: boolean = false;

  formPassword = this.fb.nonNullable.group({

    passwordActual: ['', [
      Validators.required
    ]],

nuevaPassword: ['', [
  Validators.required,
  Validators.minLength(8),
  Validators.maxLength(128),
Validators.pattern(
  /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[-_*?!@#$\/(){}=.,;:])[A-Za-z0-9\-_*?!@#$\/(){}=.,;:]+$/
)
]],

    confirmarPassword: ['', [
      Validators.required
    ]]

  });

  ngOnInit(): void {

  this.authService.me().subscribe({

    next: (res) => {

      this.cambioVoluntario =
        res.success &&
        !!res.usuario &&
        res.usuario.RequiereCambioPassword === false;

    },

    error: () => {
      this.cambioVoluntario = false;
    }

  });

}

cancelarCambio(): void {

  if (!this.cambioVoluntario || this.guardando) return;

  this.formPassword.reset();

  this.router.navigate(['/main/perfil']);

}

  cambiarPassword(): void {

    if (this.guardando) return;

    this.errorMensaje = '';

    if (this.formPassword.invalid) {

      this.formPassword.markAllAsTouched();

      this.errorMensaje =
        'Completa los campos y verifica las validaciones.';

      return;

    }

    const datos = this.formPassword.getRawValue();

    if (datos.nuevaPassword !== datos.confirmarPassword) {

      this.errorMensaje =
        'Las contraseñas no coinciden.';

      return;
    }

    if (datos.passwordActual === datos.nuevaPassword) {

      this.errorMensaje =
        'La nueva contraseña debe ser diferente de la actual.';

      return;
    }

    // Ocultar las contraseñas antes de realizar la solicitud
    this.mostrarPasswordActual = false;
    this.mostrarNuevaPassword = false;
    this.mostrarConfirmarPassword = false;

    this.guardando = true;

    this.authService.cambiarPassword(
      datos.passwordActual,
      datos.nuevaPassword,
      datos.confirmarPassword
    ).pipe(

      finalize(() => {
        this.guardando = false;
      })

    ).subscribe({

      next: () => {

        this.formPassword.reset();

        localStorage.removeItem('user');

        this.router.navigate(['/auth/login']);

      },

      error: (err) => {

        this.errorMensaje =
          err.error?.message ||
          'No fue posible actualizar la contraseña.';

      }

    });

  }

}