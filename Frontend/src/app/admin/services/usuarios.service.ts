import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, switchMap } from 'rxjs';

import { AuthService } from '../../auth/services/auth.service';

// Información de los usuarios registrados
export interface UsuarioAdmin {
  UsuarioId: number;
  NominaId: number;
  Nombres: string;
  ApellidoPaterno: string;
  ApellidoMaterno: string | null;
  Puesto: string | null;
  RolId: number;
  Activo: boolean;
  RequiereCambioPassword: boolean;
}

// Información recuperada de la tabla Empleados
export interface EmpleadoAdmin {
  Nomina: number;
  Nombre: string;
  Puesto: string | null;
}

// Datos necesarios para registrar un usuario
export interface RegistrarUsuarioRequest {
  NominaId: number;
  Nombres: string;
  ApellidoPaterno: string;
  ApellidoMaterno: string | null;
  Puesto: string | null;
  RolId: number;
  PasswordTemporal: string;
  Activo: boolean;
}

export interface EditarUsuarioRequest {
  Nombres: string;
  ApellidoPaterno: string;
  ApellidoMaterno: string | null;
  Puesto: string | null;
  RolId: number;
}

export interface EditarUsuarioRes {
  success: boolean;
  message: string;
}

export interface CambiarEstadoUsuarioRes {
  success: boolean;
  message: string;
}

// Respuesta del registro
export interface RegistroUsuarioRes {
  success: boolean;
  message: string;
  UsuarioId: number;
  NominaId: number;
  RolId: number;
}

// Información del historial administrativo
export interface AuditoriaUsuarioRes {
  AuditoriaId: number;
  NominaActor: number;
  NombreActor: string;
  NominaObjetivo: number;
  NombreObjetivo: string;
  Accion: string;
  FechaUtc: string;
  Detalle: string | null;
}

@Injectable({
  providedIn: 'root'
})
export class UsuariosService {

  private http = inject(HttpClient);
  private authService = inject(AuthService);

  private readonly api = '/api/admin/usuarios';

  // Consultar usuarios registrados
  public obtenerUsuarios(): Observable<UsuarioAdmin[]> {

    return this.http.get<UsuarioAdmin[]>(
      this.api,
      { withCredentials: true }
    );

  }

  // Buscar empleado por número de nómina
  public buscarEmpleado(
    nomina: number
  ): Observable<EmpleadoAdmin> {

    return this.http.get<EmpleadoAdmin>(
      `${this.api}/empleado/${nomina}`,
      { withCredentials: true }
    );

  }

  // Registrar un usuario
  public registrarUsuario(
    datos: RegistrarUsuarioRequest
  ): Observable<RegistroUsuarioRes> {

    return this.authService.obtenerCsrf().pipe(

      switchMap(token =>
        this.http.post<RegistroUsuarioRes>(
          this.api,
          datos,
          {
            withCredentials: true,
            headers: {
              'X-XSRF-TOKEN': token
            }
          }
        )
      )

    );

  }

  // Consultar historial administrativo
public obtenerHistorial(): Observable<AuditoriaUsuarioRes[]> {

  return this.http.get<AuditoriaUsuarioRes[]>(
    `${this.api}/historial`,
    { withCredentials: true }
  );

}

// Editar usuario
public editarUsuario(
  usuarioId: number,
  datos: EditarUsuarioRequest
): Observable<EditarUsuarioRes> {

  return this.authService.obtenerCsrf().pipe(

    switchMap(token =>
      this.http.put<EditarUsuarioRes>(
        `${this.api}/${usuarioId}`,
        datos,
        {
          withCredentials: true,
          headers: {
            'X-XSRF-TOKEN': token
          }
        }
      )

      
    )

  );

}

public cambiarEstadoUsuario(
  usuarioId: number,
  activo: boolean
): Observable<CambiarEstadoUsuarioRes> {

  return this.authService.obtenerCsrf().pipe(

    switchMap(token =>
      this.http.put<CambiarEstadoUsuarioRes>(
        `${this.api}/${usuarioId}/estado`,
        { Activo: activo },
        {
          withCredentials: true,
          headers: {
            'X-XSRF-TOKEN': token
          }
        }
      )
    )

  );

}

}