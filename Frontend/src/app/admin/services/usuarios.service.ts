import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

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

@Injectable({
  providedIn: 'root'
})
export class UsuariosService {

  private http = inject(HttpClient);

  private readonly api = '/api/admin/usuarios';

  public obtenerUsuarios(): Observable<UsuarioAdmin[]> {

    return this.http.get<UsuarioAdmin[]>(
      this.api,
      { withCredentials: true }
    );

  }

}