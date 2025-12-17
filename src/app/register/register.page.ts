import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../services/api';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { 
  IonContent, IonCardContent, IonCard, 
  IonItem, IonLabel, IonButton, IonSpinner,
  IonIcon, IonInput, IonFab, IonFabButton
} from "@ionic/angular/standalone";
import { addIcons } from 'ionicons';
import { 
  personAddOutline, alertCircleOutline, logInOutline,
  arrowBackOutline, mailOutline, lockClosedOutline, 
  personOutline, checkmarkCircleOutline, shieldOutline,
  informationCircleOutline, serverOutline
} from 'ionicons/icons';

@Component({
  selector: 'app-register',
  templateUrl: './register.page.html',
  styleUrls: ['./register.page.scss'],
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
    IonInput,
    IonFab,
    IonFabButton
  ]
})
export class RegisterPage {
  registerForm: FormGroup;
  isLoading = false;
  errorMsg = '';

  constructor(
    private fb: FormBuilder,
    private apiService: ApiService,
    private router: Router,
    private http: HttpClient
  ) {
    addIcons({ 
      personAddOutline, 
      alertCircleOutline, 
      logInOutline,
      arrowBackOutline,
      mailOutline,
      lockClosedOutline,
      personOutline,
      checkmarkCircleOutline,
      shieldOutline,
      informationCircleOutline,
      serverOutline
    });
    
    this.registerForm = this.fb.group({
      name: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      role: ['usuario'] // Siempre será 'usuario' y no se puede cambiar
    });
  }

  onRegister() {
    if (this.registerForm.invalid) {
      this.markFormGroupTouched(this.registerForm);
      return;
    }
    
    this.isLoading = true;
    this.errorMsg = '';
    
    // Aseguramos que el rol sea siempre 'usuario'
    const userData = {
      ...this.registerForm.value,
      role: 'usuario' // Forzamos el rol a 'usuario'
    };
    
    console.log('Enviando datos de registro:', userData);
    
    this.apiService.register(userData).subscribe({
      next: (res: any) => {
        console.log('Respuesta de registro:', res);
        this.isLoading = false;
        
        // Registro exitoso, redirigir al login
        this.router.navigate(['/login'], {
          queryParams: { message: 'Usuario registrado exitosamente. Inicie sesión para continuar.' }
        });
      },
      error: (err) => {
        console.error('Error de registro:', err);
        this.isLoading = false;
        
        if (err.status === 0) {
          this.errorMsg = 'Error de conexión con el servidor. Verifique que el backend esté ejecutándose.';
        } else if (err.status === 400) {
          const errorMessage = err.error?.message || 'Datos de registro inválidos.';
          this.errorMsg = Array.isArray(errorMessage) ? errorMessage[0] : errorMessage;
        } else if (err.status === 409) {
          this.errorMsg = 'El correo electrónico ya está registrado.';
        } else if (err.status === 403) {
          this.errorMsg = 'No tiene permisos para crear un usuario con ese rol.';
        } else {
          this.errorMsg = err.error?.message || 'Error de conexión con el servidor';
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