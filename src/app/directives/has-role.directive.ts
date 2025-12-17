import { Directive, OnInit, TemplateRef, ViewContainerRef, inject, Input } from '@angular/core';
import { ApiService } from '../services/api';
import { Subject, takeUntil } from 'rxjs';

@Directive({
  selector: '[hasRole]',
  standalone: true,
})
export class HasRoleDirective implements OnInit {
  private templateRef = inject(TemplateRef<any>);
  private viewContainer = inject(ViewContainerRef);
  private apiService = inject(ApiService);
  private destroy$ = new Subject<void>();
  private hasView = false;

  @Input('hasRole') role!: string;

  ngOnInit() {
    // Si no se proporciona un rol, no mostrar nada
    if (!this.role) {
      this.viewContainer.clear();
      return;
    }

    this.apiService.hasRole(this.role)
      .pipe(takeUntil(this.destroy$))
      .subscribe(hasRole => {
        if (hasRole && !this.hasView) {
          // Si tiene el rol y no se ha mostrado, mostrar el elemento
          this.viewContainer.createEmbeddedView(this.templateRef);
          this.hasView = true;
        } else if (!hasRole && this.hasView) {
          // Si no tiene el rol y se está mostrando, ocultar el elemento
          this.viewContainer.clear();
          this.hasView = false;
        }
      });
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
