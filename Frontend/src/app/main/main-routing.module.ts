import { NgModule, isDevMode } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { PanelCargaComponent } from './pages/panel-carga/panel-carga.component';
import { PanelIncrementosComponent } from './pages/panel-incrementos/panel-incrementos.component';
import { LayoutComponent } from '../shared/layouts/layout/layout.component';

import { roleGuard } from '../auth/guards/role.guard';

const routes: Routes = [
  {
    path: '',
    component: LayoutComponent,
    children: [
      { path: 'Panel-Carga', component: PanelCargaComponent },

      { path: 'Panel-Incrementos', component: PanelIncrementosComponent },
      {
  path: 'perfil',
  loadComponent: () =>
    import('./pages/perfil/perfil.component')
      .then(m => m.PerfilComponent)
},

{
  path: 'admin-preview',
  canMatch: [() => isDevMode(), roleGuard],
  data: {
    roles: [1]
  },
  loadChildren: () =>
    import('../admin/admin.module').then(m => m.AdminModule)
},

      { path: '', redirectTo: 'Panel-Carga', pathMatch: 'full' }
    ]
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class MainRoutingModule { }