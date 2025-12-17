import { Directive, OnInit, TemplateRef, ViewContainerRef, inject } from '@angular/core';
import { ApiService } from '../services/api';
import { Subject, takeUntil } from 'rxjs';

@Directive({
  selector: '[adminOnly]',
  standalone: true,
})
export class AdminOnlyDirective implements OnInit {
  private templateRef = inject(TemplateRef<any>);
  private viewContainer = inject(ViewContainerRef);
  private apiService = inject(ApiService);
  private destroy$ = new Subject<void>();
  private hasView = false;

  ngOnInit() {
    this.apiService.isAdmin()
      .pipe(takeUntil(this.destroy$))
      .subscribe(isAdmin => {
        if (isAdmin && !this.hasView) {
          // Si es admin y no se ha mostrado, mostrar el elemento
          this.viewContainer.createEmbeddedView(this.templateRef);
          this.hasView = true;
        } else if (!isAdmin && this.hasView) {
          // Si no es admin y se está mostrando, ocultar el elemento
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
