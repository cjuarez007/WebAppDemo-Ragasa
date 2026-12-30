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
  RegistrarUsuarioRequest,
  AuditoriaUsuarioRes,
  EditarUsuarioRequest
} from '../../services/usuarios.service';

interface UsuarioVista {
  usuarioId: number;
  nomina: number;
  nombre: string;
  nombres: string;
  puesto: string;
  rol: string;
  activo: boolean;
  requiereCambioPassword: boolean;
  apellidoPaterno: string;
  apellidoMaterno: string | null;
  puestoOriginal: string | null;
  rolId: number;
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

  // Historial administrativo
  mostrarHistorial = false;
  cargandoHistorial = false;
  errorHistorial = '';

historial: AuditoriaUsuarioRes[] = [];

  // Edición de usuarios
  mostrarEdicion = false;
  guardandoEdicion = false;
  errorEdicion = '';

  // Activación y desactivación de usuarios
mostrarCambioEstado: boolean = false;
guardandoEstado: boolean = false;
errorEstado: string = '';

usuarioCambioEstado: UsuarioVista | null = null;

usuarioEditando: UsuarioVista | null = null;

  // Filtros
  busqueda = '';
  filtroRol = '';

  // Datos
  usuarios: UsuarioVista[] = [];
  empleadoEncontrado: EmpleadoAdmin | null = null;

  nominaVerificada: number | null = null;
  mensajeBusqueda = '';

  private versionBusqueda = 0;

  // Visibilidad de contraseñas
  mostrarPassword = false;
  mostrarConfirmarPassword = false;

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
      Validators.pattern(/^(Administrador|Director|Gerente)$/)
    ]],

    password: ['', [
    Validators.required,
    Validators.minLength(8),
    Validators.maxLength(128),
Validators.pattern(
  /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[-_*?!@#$\/(){}=.,;:])[A-Za-z0-9\-_*?!@#$\/(){}=.,;:]+$/
)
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
  this.nominaVerificada = null;
  this.mensajeBusqueda = '';
  this.errorRegistro = '';
  this.versionBusqueda++;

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
            nombres: usuario.Nombres,
            apellidoPaterno: usuario.ApellidoPaterno,
            apellidoMaterno: usuario.ApellidoMaterno,
            puestoOriginal: usuario.Puesto,
            rolId: usuario.RolId,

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
  this.nominaVerificada = null;
  this.mensajeBusqueda = '';
  this.errorRegistro = '';
  this.mensajeRegistro = '';

  this.mostrarPassword = false;
  this.mostrarConfirmarPassword = false;

  this.mostrarFormulario = true;

}
formEdicion = this.fb.nonNullable.group({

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

  rolId: [0, [
    Validators.required,
    Validators.min(1),
    Validators.max(3)
  ]]

});

cerrarFormulario(): void {

  this.mostrarFormulario = false;
  this.formRegistro.reset();

  this.empleadoEncontrado = null;
  this.nominaVerificada = null;
  this.mensajeBusqueda = '';
  this.errorRegistro = '';

  this.mostrarPassword = false;
  this.mostrarConfirmarPassword = false;

}

  // =====================================
  // BUSCAR EMPLEADO
  // =====================================
buscarEmpleado(): void {

  if (!this.mostrarFormulario ||
      this.buscandoEmpleado ||
      this.guardandoUsuario) return;

  this.errorRegistro = '';
  this.mensajeBusqueda = '';
  this.empleadoEncontrado = null;
  this.nominaVerificada = null;

  const controlNomina =
    this.formRegistro.controls.nomina;

  if (controlNomina.invalid) {

    controlNomina.markAsTouched();

    this.errorRegistro =
      'Ingresa un número de nómina válido.';

    return;

  }

  const nomina = Number(controlNomina.value);
  const version = ++this.versionBusqueda;

  this.buscandoEmpleado = true;

  this.usuariosService.buscarEmpleado(nomina)
    .pipe(
      finalize(() => {
        this.buscandoEmpleado = false;
      })
    )
    .subscribe({

      next: (empleado) => {

        if (!this.mostrarFormulario ||
            Number(controlNomina.value) !== nomina ||
            version !== this.versionBusqueda) {
          return;
        }

        this.empleadoEncontrado = empleado;
        this.nominaVerificada = nomina;

        this.mensajeBusqueda =
          'Empleado encontrado. Verifica y completa sus datos.';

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
            Number(controlNomina.value) !== nomina ||
            version !== this.versionBusqueda) {
          return;
        }

        // Permitir registro manual de una nómina nueva
        if (err.status === 404 &&
            err.error?.codigo === 'EMPLEADO_NO_ENCONTRADO') {

          this.nominaVerificada = nomina;

          this.mensajeBusqueda =
            'Nómina no encontrada. Puedes ingresar los datos manualmente.';

          this.formRegistro.patchValue({
            nombres: '',
            apellidoPaterno: '',
            apellidoMaterno: '',
            puesto: ''
          });

          return;

        }

        // Cualquier otro error impide continuar
        this.nominaVerificada = null;

        this.errorRegistro =
          err.error?.message ||
          'No fue posible verificar la nómina.';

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

  const camposInvalidos = Object.entries(
    this.formRegistro.controls
  )
  .filter(([_, control]) => control.invalid)
  .map(([nombre, control]) => {

    const errores = Object.keys(
      control.errors ?? {}
    ).join(', ');

    return `${nombre} (${errores})`;

  });

  this.errorRegistro =
    'Verifica los siguientes campos: ' +
    camposInvalidos.join('; ');

  return;
}

    const datos = this.formRegistro.getRawValue();

    const nomina = Number(datos.nomina);

// Verificar que la nómina haya sido consultada
if (this.nominaVerificada !== nomina) {

  this.errorRegistro =
    'Primero debes buscar y verificar el número de nómina.';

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

const rolId = datos.rol === 'Administrador'
  ? 1
  : datos.rol === 'Director'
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

    this.mostrarPassword = false;
    this.mostrarConfirmarPassword = false;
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

  // =====================================
// HISTORIAL ADMINISTRATIVO
// =====================================

public abrirHistorial(): void {

  this.mostrarHistorial = true;

  this.cargarHistorial();

}

public cargarHistorial(): void {

  if (this.cargandoHistorial) return;

  this.cargandoHistorial = true;
  this.errorHistorial = '';
  this.historial = [];

  this.usuariosService.obtenerHistorial()
    .pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => {
        this.cargandoHistorial = false;
      })
    )
    .subscribe({

      next: (res) => {

        this.historial = res;

      },

      error: (err) => {

        if (err.status === 401) {

          this.errorHistorial =
            'No existe una sesión válida.';

        } else if (err.status === 403) {

          this.errorHistorial =
            'No tienes permisos para consultar el historial.';

        } else {

          this.errorHistorial =
            'No fue posible consultar el historial.';

        }

      }

    });

}

public cerrarHistorial(): void {

  this.mostrarHistorial = false;

}

// =====================================
// EDICIÓN DE USUARIOS
// =====================================

public abrirEdicion(usuario: UsuarioVista): void {

  if (this.guardandoEdicion) return;

  this.usuarioEditando = usuario;
  this.errorEdicion = '';
  this.mensajeRegistro = '';

  this.formEdicion.reset({

    nombres: usuario.nombres,

    apellidoPaterno: usuario.apellidoPaterno,

    apellidoMaterno: usuario.apellidoMaterno ?? '',

    puesto: usuario.puestoOriginal ?? '',

    rolId: usuario.rolId

  });

  this.mostrarEdicion = true;

}

public cerrarEdicion(): void {

  this.mostrarEdicion = false;
  this.usuarioEditando = null;
  this.errorEdicion = '';
  this.formEdicion.reset();

}

public guardarEdicion(): void {

  if (this.guardandoEdicion ||
      !this.usuarioEditando) return;

  this.errorEdicion = '';

  if (this.formEdicion.invalid) {

    this.formEdicion.markAllAsTouched();

    this.errorEdicion =
      'Completa los campos obligatorios y verifica los datos.';

    return;

  }

  const datos = this.formEdicion.getRawValue();

  const usuarioId = this.usuarioEditando.usuarioId;

  const usuarioActualizado: EditarUsuarioRequest = {

    Nombres: datos.nombres.trim(),

    ApellidoPaterno: datos.apellidoPaterno.trim(),

    ApellidoMaterno:
      datos.apellidoMaterno.trim() || null,

    Puesto:
      datos.puesto.trim() || null,

    RolId: datos.rolId

  };

  this.guardandoEdicion = true;

  this.usuariosService.editarUsuario(
    usuarioId,
    usuarioActualizado
  )
  .pipe(

    takeUntilDestroyed(this.destroyRef),

    finalize(() => {
      this.guardandoEdicion = false;
    })

  )
  .subscribe({

    next: (res) => {

      this.mensajeRegistro = res.message;

      this.cerrarEdicion();

      this.cargarUsuarios();

    },

    error: (err) => {

      this.errorEdicion =
        err.error?.message ||
        'No fue posible actualizar el usuario.';

    }

  });

}

abrirCambioEstado(usuario: UsuarioVista): void {

  this.usuarioCambioEstado = usuario;
  this.errorEstado = '';
  this.mensajeRegistro = '';
  this.mostrarCambioEstado = true;

}

cerrarCambioEstado(): void {

  if (this.guardandoEstado) return;

  this.mostrarCambioEstado = false;
  this.usuarioCambioEstado = null;
  this.errorEstado = '';

}

confirmarCambioEstado(): void {

  if (this.guardandoEstado ||
      !this.usuarioCambioEstado) return;

  this.errorEstado = '';

  const usuario = this.usuarioCambioEstado;
  const nuevoEstado = !usuario.activo;

  this.guardandoEstado = true;

  this.usuariosService.cambiarEstadoUsuario(
    usuario.usuarioId,
    nuevoEstado
  )
  .pipe(
    finalize(() => {
      this.guardandoEstado = false;
    })
  )
  .subscribe({

    next: (res) => {

      this.mensajeRegistro = res.message;

      this.mostrarCambioEstado = false;
      this.usuarioCambioEstado = null;

      this.cargarUsuarios();

    },

    error: (err) => {

      this.errorEstado =
        err.error?.message ||
        'No fue posible cambiar el estado del usuario.';

    }

  });

}



}