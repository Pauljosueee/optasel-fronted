import { Routes } from '@angular/router';
import { TabsPage } from './tabs.page';
import { AdminGuard } from '../guards/admin.guard';

export const routes: Routes = [
  {
    path: '',
    component: TabsPage,
    children: [
      // Tab1 - Inventario (general) - Accesible para todos los usuarios
      {
        path: 'tab1',
        loadComponent: () => import('../tab1/tab1.page').then(m => m.Tab1Page)
      },
      
      // Tab2 - Categorías (admin) - Solo para administradores
      {
        path: 'tab2',
        loadComponent: () => import('../tab2/tab2.page').then(m => m.Tab2Page),
        canActivate: [AdminGuard]  // Protegido con AdminGuard
      },
      
      // Tab3 - Productos (admin) - Solo para administradores
      {
        path: 'tab3',
        loadComponent: () => import('../tab3/tab3.page').then(m => m.Tab3Page),
        canActivate: [AdminGuard]  // Protegido con AdminGuard
      },
      
      // Historial - Solo para administradores
      {
        path: 'history',
        loadComponent: () => import('../history/history.page').then(m => m.HistoryPage),
        canActivate: [AdminGuard]  // Protegido con AdminGuard
      },
      
      // Perfil - Para todo usuario autenticado
      {
        path: 'profile',
        loadComponent: () => import('../profile/profile.component').then(m => m.ProfileComponent)
      },
      
      // Ruta por defecto dentro de tabs
      {
        path: '',
        redirectTo: '/tabs/tab1',
        pathMatch: 'full'
      }
    ]
  },
  {
    path: '',
    redirectTo: '/tabs/tab1',
    pathMatch: 'full'
  }
];