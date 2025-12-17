import { Routes } from '@angular/router';
import { AuthGuard } from './guards/auth.guard';
import { AdminGuard } from './guards/admin.guard';

export const routes: Routes = [
  { path: 'login', loadComponent: () => import('./login/login.page').then(m => m.LoginPage) },
  { path: 'register', loadComponent: () => import('./register/register.page').then(m => m.RegisterPage) },
  { path: 'tabs', loadChildren: () => import('./tabs/tabs.routes').then(m => m.routes), canActivate: [AuthGuard] },
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  {
    path: 'admin/users',
    loadComponent: () => import('./admin/users/users.page').then(m => m.UsersPage),
    canActivate: [AuthGuard, AdminGuard]
  },
  { path: '**', redirectTo: 'login' }
];