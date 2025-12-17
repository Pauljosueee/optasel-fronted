import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { BehaviorSubject } from 'rxjs';

import { AuthGuard } from './auth.guard';
import { ApiService } from '../services/api';

describe('AuthGuard', () => {
  let guard: AuthGuard;
  let apiServiceMock: jasmine.SpyObj<ApiService>;
  let routerMock: jasmine.SpyObj<Router>;
  let tokenSubject: BehaviorSubject<string | null>;

  beforeEach(() => {
    tokenSubject = new BehaviorSubject<string | null>(null);
    
    apiServiceMock = jasmine.createSpyObj('ApiService', [], {
      token$: tokenSubject.asObservable()
    });
    
    routerMock = jasmine.createSpyObj('Router', ['createUrlTree']);

    TestBed.configureTestingModule({
      providers: [
        AuthGuard,
        { provide: ApiService, useValue: apiServiceMock },
        { provide: Router, useValue: routerMock }
      ]
    });
    
    guard = TestBed.inject(AuthGuard);
  });

  it('should be created', () => {
    expect(guard).toBeTruthy();
  });
});