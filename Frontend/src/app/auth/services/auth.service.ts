import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, map, switchMap } from 'rxjs';

import { User } from '../interfaces/user';
import { UserRes } from '../interfaces/user-res';

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private readonly api = '/api/Usuarios';

  constructor(private httpClient: HttpClient) { }

  // Obtener token de protección CSRF
  public obtenerCsrf(): Observable<string> {
    return this.httpClient.get<{ csrfToken: string }>(
      `${this.api}/csrf`,
      { withCredentials: true }
    ).pipe(
      map(res => res.csrfToken)
    );
  }

  // Iniciar sesión
  public login(user: User): Observable<UserRes> {
    return this.obtenerCsrf().pipe(
      switchMap(token =>
        this.httpClient.post<UserRes>(
          `${this.api}/login`,
          user,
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

  public cambiarPassword(
  passwordActual: string,
  nuevaPassword: string,
  confirmarPassword: string
): Observable<{ success: boolean; message: string }> {

  return this.obtenerCsrf().pipe(

    switchMap(token =>
      this.httpClient.post<{
        success: boolean;
        message: string;
      }>(
        `${this.api}/cambiar-password`,
        {
          PasswordActual: passwordActual,
          NuevaPassword: nuevaPassword,
          ConfirmarPassword: confirmarPassword
        },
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

  // Consultar la sesión actual
  public me(): Observable<UserRes> {
    return this.httpClient.get<UserRes>(
      `${this.api}/me`,
      { withCredentials: true }
    );
  }

  // Finalizar sesión
  public logout(): Observable<{
    success: boolean;
    message: string;
  }> {
    return this.obtenerCsrf().pipe(
      switchMap(token =>
        this.httpClient.post<{
          success: boolean;
          message: string;
        }>(
          `${this.api}/logout`,
          {},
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