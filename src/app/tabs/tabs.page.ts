import { Component, EnvironmentInjector, inject } from '@angular/core';
import { IonTabs, IonTabBar, IonTabButton, IonIcon, IonLabel } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { triangle, ellipse, square, cubeOutline, listOutline, cartOutline, personOutline, settingsOutline, timeOutline } from 'ionicons/icons';
import { CommonModule } from '@angular/common';
import { AdminOnlyDirective } from '../directives';
import { ApiService } from '../services/api';

@Component({
  selector: 'app-tabs',
  templateUrl: 'tabs.page.html',
  styleUrls: ['tabs.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    IonTabs, 
    IonTabBar, 
    IonTabButton, 
    IonIcon, 
    IonLabel,
    AdminOnlyDirective
  ],
})
export class TabsPage {
  public environmentInjector = inject(EnvironmentInjector);
  public apiService = inject(ApiService);
  public userRole = '';

  constructor() {
    addIcons({ 
      triangle, ellipse, square, 
      cubeOutline, listOutline, cartOutline,
      personOutline, settingsOutline, timeOutline
    });
    
    // Obtener el rol del usuario para mostrar/ocultar elementos
    this.apiService.getUserRole();
  }
}
