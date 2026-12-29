import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { IncrementosRes } from '../interfaces/incrementos-res';

@Injectable({
  providedIn: 'root'
})
export class IncrementosService {

  constructor(private httpClient : HttpClient) { }

  private headers = new HttpHeaders({
    'Content-Type': 'application/json'
  });


  public getAllIncrementos():Observable<IncrementosRes[]>{
    return this.httpClient.get<IncrementosRes[]>('/api/incrementos/all')
  }

  public getJefesIncrementos(nominaID:number):Observable<IncrementosRes[]>{
    return this.httpClient.get<IncrementosRes[]>(`/api/incrementos/jefes/${nominaID}`)
  }

  public getEmpleadosIncrementos(nominaID:number):Observable<IncrementosRes[]>{
    return this.httpClient.get<IncrementosRes[]>(`/api/incrementos/empleados/${nominaID}`)
  }

  public actualizarEmpleado(empleado: IncrementosRes) {
    return this.httpClient.put<IncrementosRes>(`/api/incrementos/updateIncremento/${empleado.Nomina}`, empleado, {headers:this.headers});
  }
  public getUserIncrementos(nominaID:number):Observable<IncrementosRes[]>{
    return this.httpClient.get<IncrementosRes[]>(`/api/incrementos/user/${nominaID}`)
  }
  
}
