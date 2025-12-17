import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../services/api';
import { LoggingService } from '../services/logging.service';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { 
  IonContent, IonCardContent, IonCard, 
  IonItem, IonLabel, IonButton, IonSpinner,
  IonIcon, IonInput
} from "@ionic/angular/standalone";
import { addIcons } from 'ionicons';
import { 
  cubeOutline, personAddOutline, alertCircleOutline, 
  logInOutline, mailOutline, lockClosedOutline,
  serverOutline, informationCircleOutline, chevronUpOutline,
  chevronDownOutline, shieldOutline
} from 'ionicons/icons';

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  standalone: true,
  imports: [
    CommonModule, 
    ReactiveFormsModule,
    RouterLink,
    IonSpinner, 
    IonButton, 
    IonLabel, 
    IonItem, 
    IonCard, 
    IonCardContent, 
    IonContent,
    IonIcon,
    IonInput
  ]
})
export class LoginPage implements OnInit {
  loginForm: FormGroup;
  isLoading = false;
  errorMsg = '';

  constructor(
    private fb: FormBuilder,
    private apiService: ApiService,
    private loggingService: LoggingService,
    private router: Router,
    private http: HttpClient
  ) {
    addIcons({ 
      cubeOutline, 
      personAddOutline, 
      alertCircleOutline, 
      logInOutline, 
      mailOutline, 
      lockClosedOutline
    });
    
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', Validators.required]
    });
  }
  
  ngOnInit() {
    // Página limpia sin lógica de administrador automática
  }
  


  onLogin() {
    if (this.loginForm.invalid) {
      this.markFormGroupTouched(this.loginForm);
      return;
    }
    
    this.isLoading = true;
    this.errorMsg = '';

    
    const credentials = this.loginForm.value;
    
    console.log('🔐 Iniciando login para:', credentials.email);
    
    // Limpiar cualquier sesión anterior
    this.apiService.logout();
    
    this.apiService.login(credentials).subscribe({
      next: (response: any) => {
        console.log('✅ Login exitoso:', response);
        this.isLoading = false;
        
        // El ApiService ya maneja el token y la persistencia
        // Simplemente navegamos a la página principal
        this.router.navigate(['/tabs']);
      },
      error: (err) => {
        console.error('Error de inicio de sesión:', err);
        this.isLoading = false;
        
        if (err.status === 0) {
          this.errorMsg = 'Error de conexión con el servidor. Verifique que el backend esté ejecutándose.';
        } else if (err.status === 401) {
          this.errorMsg = 'Credenciales incorrectas. Verifique su email y contraseña.';
        } else if (err.status === 403) {
          this.errorMsg = 'No tiene permisos para acceder.';
        } else if (err.status === 404) {
          this.errorMsg = 'Endpoint de autenticación no encontrado. Verifique la configuración del backend.';
        } else {
          this.errorMsg = err.error?.message || 'Error en el servidor. Por favor, intente más tarde.';
        }
      }
    });
  }



  // Utility method to mark all controls as touched
  private markFormGroupTouched(formGroup: FormGroup) {
    Object.values(formGroup.controls).forEach(control => {
      control.markAsTouched();
      if (control instanceof FormGroup) {
        this.markFormGroupTouched(control);
      }
    });
  }
}