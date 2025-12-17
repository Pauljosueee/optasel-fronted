import { Injectable } from '@angular/core';
import { CanActivate, Router, UrlTree } from '@angular/router';
import { ApiService } from '../services/api';
import { Observable, map, take } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class AdminGuard implements CanActivate {
  constructor(private apiService: ApiService, private router: Router) {}

  canActivate(): Observable<boolean | UrlTree> | Promise<boolean | UrlTree> | boolean | UrlTree {
    return this.apiService.isAdmin().pipe(
      take(1),
      map(isAdmin => {
        // Si es administrador, permitir acceso
        if (isAdmin) {
          return true;
        }
        
        // Si no es administrador, redirigir a la tab1 (inventario)
        return this.router.createUrlTree(['/tabs/tab1']);
      })
    );
  }
}
