import { Component } from '@angular/core';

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
}