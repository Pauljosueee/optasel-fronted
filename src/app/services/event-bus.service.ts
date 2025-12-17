import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class EventBusService {
  private logUpdateSubject = new Subject<void>();

  // Observable para notificar cuando se actualizen los logs
  logUpdate$ = this.logUpdateSubject.asObservable();

  // Método para notificar que se creó un nuevo log
  notifyLogUpdate() {
    this.logUpdateSubject.next();
  }
}