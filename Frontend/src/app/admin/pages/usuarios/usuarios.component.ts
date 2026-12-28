import { Component, inject } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';

interface UsuarioVista {
  nomina: number;
  nombre: string;
  puesto: string;
  rol: string;
  activo: boolean;
}

@Component({
  selector: 'app-usuarios',
  templateUrl: './usuarios.component.html',
  styleUrl: './usuarios.component.css'
})
export class UsuariosComponent {

  private fb = inject(FormBuilder);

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

  usuarios: UsuarioVista[] = [
    {
      nomina: 99000101,
      nombre: 'Usuario de prueba A',
      puesto: 'Administrador',
      rol: 'Administrador',
      activo: true
    },
    {
      nomina: 99000102,
      nombre: 'Usuario de prueba B',
      puesto: 'Administrador',
      rol: 'Administrador',
      activo: true
    },
    {
      nomina: 99000103,
      nombre: 'Usuario de prueba C',
      puesto: 'Director',
      rol: 'Director',
      activo: true
    },
    {
      nomina: 99000104,
      nombre: 'Usuario de prueba D',
      puesto: 'Director',
      rol: 'Director',
      activo: true
    }
  ];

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

  // Registro temporal, únicamente para la vista previa.
  this.usuarios.push({

    nomina: nomina,

    nombre: [
      datos.nombres.trim(),
      datos.apellidoPaterno.trim(),
      datos.apellidoMaterno.trim()
    ].filter(Boolean).join(' '),

    puesto: datos.puesto.trim(),

    rol: datos.rol,

    activo: datos.activo

  });

  this.mensajeRegistro =
    'Usuario agregado correctamente a la vista previa.';

  this.cerrarFormulario();

}
}