/// <reference types="jasmine" />
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';

import { PerfilComponent } from './perfil.component';
import { AuthService } from '../../../auth/services/auth.service';

describe('PerfilComponent', () => {

  let component: PerfilComponent;
  let fixture: ComponentFixture<PerfilComponent>;

  const authServiceMock = {
    me: () => of({
      success: true,
      usuario: {
        UsuarioId: 1,
        Nombres: 'Usuario',
        ApellidoPaterno: 'Prueba',
        ApellidoMaterno: 'Test',
        Puesto: 'Gerente',
        NominaId: 99000101,
        RolId: 3,
        RequiereCambioPassword: false
      }
    })
  };

  beforeEach(async () => {

    await TestBed.configureTestingModule({

      imports: [PerfilComponent],

      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: authServiceMock
        }
      ]

    }).compileComponents();

    fixture = TestBed.createComponent(PerfilComponent);
    component = fixture.componentInstance;

    fixture.detectChanges();

  });

  it('debe crear el componente', () => {
    expect(component).toBeTruthy();
  });

  it('debe recuperar la informacion del usuario', () => {
    expect(component.usuario?.NominaId).toBe(99000101);
  });

  it('debe mostrar el nombre completo', () => {
    expect(component.nombreCompleto)
      .toBe('Usuario Prueba Test');
  });

  it('debe identificar el rol del usuario', () => {
    expect(component.nombreRol).toBe('Gerente');
  });

});