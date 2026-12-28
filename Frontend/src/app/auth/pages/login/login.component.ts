import { Component, inject } from '@angular/core';
import { FormBuilder, Validators, FormGroup } from '@angular/forms';
import { AuthService } from '../../services/auth.service';
import { User } from '../../interfaces/user';
import { UserRes } from '../../interfaces/user-res';
import { Router, RouterLink } from '@angular/router';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent {
  private formBuilder = inject(FormBuilder);
  private svAuth = inject(AuthService);  
  private  router = inject(Router)

  public formLogin: FormGroup = this.formBuilder.group({
  userID: ['', [
    Validators.required,
    Validators.pattern(/^[0-9]+$/),
    Validators.min(1),
    Validators.max(2147483647)
  ]],
  password: ['', [Validators.required]]
});

  public saveUserLocalStorage(res : UserRes):void 
  {     
    localStorage.setItem('user', JSON.stringify(res));
  } 

  public loadLocalStorage():void{ 

    if(!localStorage.getItem('user')) return; 
    
    const temporal = JSON.parse(localStorage.getItem('user')!) 
    
    } 
  
  public login(){

    if (this.formLogin.invalid) {
    this.formLogin.markAllAsTouched();
    alert('Ingresa una nómina válida y tu contraseña.');
    return;
  }
    let user: User = {
      NominaID: Number(this.formLogin.get("userID")?.value),
      Password: this.formLogin.get("password")?.value
    };

    this.svAuth.login(user).subscribe({
      next: (res: UserRes) => {
  
        this.saveUserLocalStorage(res)
  
        // Redirigir
        this.router.navigate(['/main']);
      },
      error: err => {
        console.error('Login incorrecto', err);
        if(localStorage.getItem('user')){
          localStorage.removeItem('user');
        }
        alert('Usuario o contraseña incorrectos');
      }
    })
    
  }
}
