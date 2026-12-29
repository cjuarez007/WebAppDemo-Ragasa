import {
  Component,
  inject,
  OnInit,
  DestroyRef
} from '@angular/core';

import { FormBuilder, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import {
  UsuariosService,
  EmpleadoAdmin,
  RegistrarUsuarioRequest
} from '../../services/usuarios.service';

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
  private destroyRef = inject(DestroyRef);

  // Estados de la pantalla
  cargandoUsuarios = false;
  buscandoEmpleado = false;
  guardandoUsuario = false;
  mostrarFormulario = false;

  errorCarga = '';
  errorRegistro = '';
  mensajeRegistro = '';

  // Filtros
  busqueda = '';
  filtroRol = '';

  // Datos
  usuarios: UsuarioVista[] = [];
  empleadoEncontrado: EmpleadoAdmin | null = null;

  // Formulario de registro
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

    apellidoMaterno: ['', [
      Validators.maxLength(50)
    ]],

    puesto: ['', [
      Validators.maxLength(50)
    ]],

    rol: ['', [
      Validators.required,
      Validators.pattern(/^(Director|Gerente)$/)
    ]],

    password: ['', [
      Validators.required,
      Validators.minLength(15),
      Validators.maxLength(128),
      Validators.pattern(/\S/)
    ]],

    confirmarPassword: ['', [
      Validators.required
    ]],

    activo: [true],

    requiereCambioPassword: [{
      value: true,
      disabled: true
    }]

  });

  ngOnInit(): void {

    this.cargarUsuarios();

    // Invalidar la búsqueda si cambia la nómina
    this.formRegistro.controls.nomina.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {

        this.empleadoEncontrado = null;
        this.errorRegistro = '';

        this.formRegistro.patchValue({
          nombres: '',
          apellidoPaterno: '',
          apellidoMaterno: '',
          puesto: ''
        }, { emitEvent: false });

      });

  }

  // =====================================
  // CONSULTA DE USUARIOS
  // =====================================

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

  // =====================================
  // INDICADORES Y FILTROS
  // =====================================

  contarRol(rol: string): number {

    return this.usuarios.filter(
      u => u.rol === rol
    ).length;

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

  // =====================================
  // FORMULARIO
  // =====================================

  abrirFormulario(): void {

    this.formRegistro.reset();

    this.empleadoEncontrado = null;
    this.errorRegistro = '';
    this.mensajeRegistro = '';
    this.mostrarFormulario = true;

  }

  cerrarFormulario(): void {

    this.mostrarFormulario = false;
    this.formRegistro.reset();
    this.empleadoEncontrado = null;
    this.errorRegistro = '';

  }

  // =====================================
  // BUSCAR EMPLEADO
  // =====================================

  buscarEmpleado(): void {

    if (this.buscandoEmpleado ||
        this.guardandoUsuario) return;

    this.errorRegistro = '';
    this.empleadoEncontrado = null;

    const controlNomina =
      this.formRegistro.controls.nomina;

    if (controlNomina.invalid) {

      controlNomina.markAsTouched();

      this.errorRegistro =
        'Ingresa un número de nómina válido.';

      return;

    }

    const nomina = Number(controlNomina.value);

    this.buscandoEmpleado = true;

    this.usuariosService.buscarEmpleado(nomina)
      .pipe(
        finalize(() => {
          this.buscandoEmpleado = false;
        })
      )
      .subscribe({

        next: (empleado) => {

          // Evitar utilizar una respuesta anterior
          if (!this.mostrarFormulario ||
              Number(controlNomina.value) !== nomina) {
            return;
          }

          this.empleadoEncontrado = empleado;

          // Recuperar el puesto sin truncarlo
          const puesto = empleado.Puesto ?? '';

          this.formRegistro.patchValue({

            nombres: '',
            apellidoPaterno: '',
            apellidoMaterno: '',

            puesto: puesto.length <= 50
              ? puesto
              : ''

          });

        },

        error: (err) => {

          if (!this.mostrarFormulario ||
              Number(controlNomina.value) !== nomina) {
            return;
          }

          this.errorRegistro =
            err.error?.message ||
            'No fue posible encontrar al empleado.';

        }

      });

  }

  // =====================================
  // REGISTRAR USUARIO
  // =====================================

  registrarUsuario(): void {

    if (this.guardandoUsuario ||
        this.buscandoEmpleado) return;

    this.errorRegistro = '';

    if (this.formRegistro.invalid) {

      this.formRegistro.markAllAsTouched();

      this.errorRegistro =
        'Completa los campos obligatorios.';

      return;

    }

    const datos = this.formRegistro.getRawValue();

    const nomina = Number(datos.nomina);

    // Verificar que se haya consultado al empleado
    if (!this.empleadoEncontrado ||
        this.empleadoEncontrado.Nomina !== nomina) {

      this.errorRegistro =
        'Primero debes buscar y verificar al empleado.';

      return;

    }

    if (datos.password !== datos.confirmarPassword) {

      this.errorRegistro =
        'Las contraseñas no coinciden.';

      return;

    }

    // Comprobar duplicados visibles en el listado
    const existeUsuario = this.usuarios.some(
      usuario => usuario.nomina === nomina
    );

    if (existeUsuario) {

      this.errorRegistro =
        'El número de nómina ya existe.';

      return;

    }

    const rolId = datos.rol === 'Director'
      ? 2
      : datos.rol === 'Gerente'
        ? 3
        : 0;

    if (rolId === 0) {

      this.errorRegistro =
        'Selecciona un rol válido.';

      return;

    }

    const nuevoUsuario: RegistrarUsuarioRequest = {

      NominaId: nomina,
      Nombres: datos.nombres.trim(),
      ApellidoPaterno: datos.apellidoPaterno.trim(),

      ApellidoMaterno:
        datos.apellidoMaterno.trim() || null,

      Puesto:
        datos.puesto.trim() || null,

      RolId: rolId,
      PasswordTemporal: datos.password,
      Activo: datos.activo

    };

    this.guardandoUsuario = true;

    this.usuariosService.registrarUsuario(nuevoUsuario)
      .pipe(
        finalize(() => {
          this.guardandoUsuario = false;
        })
      )
      .subscribe({

        next: () => {

          this.mensajeRegistro =
            'Usuario registrado correctamente.';

          this.cerrarFormulario();

          this.cargarUsuarios();

        },

        error: (err) => {

          this.errorRegistro =
            err.error?.message ||
            'No fue posible registrar al usuario.';

        }

      });

  }

}