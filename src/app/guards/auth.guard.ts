import { Injectable } from '@angular/core';
import { CanActivate, Router, UrlTree } from '@angular/router';
import { ApiService } from '../services/api';
import { Observable, map, take } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class AuthGuard implements CanActivate {
  constructor(private apiService: ApiService, private router: Router) {}

  canActivate(): Observable<boolean | UrlTree> | Promise<boolean | UrlTree> | boolean | UrlTree {
    return this.apiService.isAuthenticated().pipe(
      take(1),
      map(isAuth => {
        // Si está autenticado, permitir acceso
        if (isAuth) {
          return true;
        }
        
        // Si no está autenticado, redirigir al login
        return this.router.createUrlTree(['/login']);
      })
    );
  }
}