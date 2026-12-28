import { Component, inject, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { finalize } from 'rxjs';

import { UsuariosService } from '../../services/usuarios.service';

interface UsuarioVista {
  usuarioId: number;
  nomina: number;
  nombre: string;
  puesto: string;
  rol: string;
  activo: boolean;
  requiereCambioPassword: boolean;
}

@Component({
  selector: 'app-usuarios',
  templateUrl: './usuarios.component.html',
  styleUrl: './usuarios.component.css'
})
export class UsuariosComponent implements OnInit {

  private fb = inject(FormBuilder);
  private usuariosService = inject(UsuariosService);

cargandoUsuarios: boolean = false;
errorCarga: string = '';

mostrarFormulario: boolean = false;
errorRegistro: string = '';
mensajeRegistro: string = '';

formRegistro = this.fb.nonNullable.group({

  nomina: ['', [
    Validators.required,
    Validators.pattern(/^[0-9]+$/),
    Validators.min(1),
    Validators.max(2147483647)
  ]],

  nombres: ['', [
    Validators.required,
    Validators.maxLength(50),
    Validators.pattern(/\S/)
  ]],

  apellidoPaterno: ['', [
    Validators.required,
    Validators.maxLength(50),
    Validators.pattern(/\S/)
  ]],

  apellidoMaterno: ['', [Validators.maxLength(50)]],

  puesto: ['', [Validators.maxLength(50)]],

  rol: ['', [Validators.required]],

  password: ['', [
    Validators.required,
    Validators.minLength(8),
    Validators.maxLength(128),
    Validators.pattern(
      /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[-*?!@#$\/(){}=.,;:])[A-Za-z0-9\-*?!@#$\/(){}=.,;:]+$/
    )
  ]],

  confirmarPassword: ['', [Validators.required]],

  activo: [true],

  requiereCambioPassword: [true]

});

  busqueda: string = '';
  filtroRol: string = '';

usuarios: UsuarioVista[] = [];

ngOnInit(): void {
  this.cargarUsuarios();
}

private obtenerNombreRol(rolId: number): string {

  switch (rolId) {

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

public cargarUsuarios(): void {

  this.cargandoUsuarios = true;
  this.errorCarga = '';

  this.usuariosService.obtenerUsuarios()
    .pipe(
      finalize(() => {
        this.cargandoUsuarios = false;
      })
    )
    .subscribe({

      next: (res) => {

        this.usuarios = res.map(usuario => ({

          usuarioId: usuario.UsuarioId,

          nomina: usuario.NominaId,

          nombre: [
            usuario.Nombres,
            usuario.ApellidoPaterno,
            usuario.ApellidoMaterno
          ].filter(Boolean).join(' '),

          puesto: usuario.Puesto ?? 'Sin especificar',

          rol: this.obtenerNombreRol(usuario.RolId),

          activo: usuario.Activo,

          requiereCambioPassword:
            usuario.RequiereCambioPassword

        }));

      },

      error: (err) => {

        this.usuarios = [];

        if (err.status === 401) {

          this.errorCarga =
            'No existe una sesión válida.';

        } else if (err.status === 403) {

          this.errorCarga =
            'No tienes permisos vigentes o debes actualizar tu contraseña.';

        } else {

          this.errorCarga =
            'No fue posible consultar los usuarios.';

        }

      }

    });

}

  contarRol(rol: string): number {
    return this.usuarios.filter(u => u.rol === rol).length;
  }

  get usuariosFiltrados(): UsuarioVista[] {

    const texto = this.busqueda.trim().toLowerCase();

    return this.usuarios.filter(usuario => {

      const coincideBusqueda =
        usuario.nombre.toLowerCase().includes(texto) ||
        usuario.nomina.toString().includes(texto);

      const coincideRol =
        this.filtroRol === '' ||
        usuario.rol === this.filtroRol;

      return coincideBusqueda && coincideRol;
    });
  }

  abrirFormulario(): void {

  this.formRegistro.reset();
  this.errorRegistro = '';
  this.mensajeRegistro = '';
  this.mostrarFormulario = true;

}

cerrarFormulario(): void {

  this.mostrarFormulario = false;
  this.formRegistro.reset();
  this.errorRegistro = '';

}

registrarUsuario(): void {

  this.errorRegistro = '';

  if (this.formRegistro.invalid) {

    this.formRegistro.markAllAsTouched();

    this.errorRegistro =
      'Completa los campos obligatorios y verifica las validaciones.';

    return;
  }

  const datos = this.formRegistro.getRawValue();

  if (datos.password !== datos.confirmarPassword) {

    this.errorRegistro = 'Las contraseñas no coinciden.';
    return;

  }

  const nomina = Number(datos.nomina);

  const existeUsuario = this.usuarios.some(
    usuario => usuario.nomina === nomina
  );

  if (existeUsuario) {

    this.errorRegistro = 'El número de nómina ya existe.';
    return;

  }

this.errorRegistro =
  'El registro de usuarios todavía no está habilitado.';

}
}