import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { 
  IonHeader, IonContent, IonCard, IonCardContent, IonToolbar, 
  IonTitle, IonItem, IonLabel, IonButton, IonIcon, IonAvatar,
  AlertController, ToastController
} from '@ionic/angular/standalone';
import { ApiService } from '../services/api';
import { addIcons } from 'ionicons';
import { 
  personOutline, 
  mailOutline, 
  logOutOutline, 
  shieldOutline,
  checkmarkCircle,
  refreshOutline,
  informationCircleOutline,
  eyeOutline
} from 'ionicons/icons';
import { Router, NavigationEnd } from '@angular/router';
import { Subscription, filter } from 'rxjs';

@Component({
  selector: 'app-profile',
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.scss'],
  standalone: true,
  imports: [
    CommonModule,
    IonHeader,
    IonContent,
    IonCard,
    IonCardContent,
    IonToolbar,
    IonTitle,
    IonItem,
    IonLabel,
    IonButton,
    IonIcon,
    IonAvatar
  ]
})
export class ProfileComponent implements OnInit, OnDestroy {
  userName: string = '';
  userEmail: string | null = null;
  userRole: string | null = null;
  private navigationSubscription: Subscription | null = null;

  constructor(
    private apiService: ApiService, 
    private router: Router,
    private alertCtrl: AlertController,
    private toastCtrl: ToastController
  ) {
    addIcons({ 
      personOutline, 
      mailOutline, 
      logOutOutline, 
      shieldOutline,
      checkmarkCircle,
      refreshOutline,
      informationCircleOutline,
      eyeOutline
    });
  }

  ngOnInit() {
    // Al iniciar el componente, forzamos una carga completa de datos
    this.loadUserData(true);
    
    // Subscribirse a eventos de navegación para actualizar el perfil
    this.navigationSubscription = this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe(() => {
        // Cada vez que hay navegación, recargamos los datos del perfil
        this.loadUserData(false);
      });
  }
  
  ngOnDestroy() {
    // Limpiar suscripción al destruir el componente
    if (this.navigationSubscription) {
      this.navigationSubscription.unsubscribe();
    }
  }
  
  // Recarga los datos del usuario actual desde el backend
  async loadUserData(showDebug: boolean = false) {
    console.log('Cargando datos de usuario para el perfil...');
    
    // Limpiar datos anteriores
    this.userName = '';
    this.userEmail = null;
    this.userRole = null;

    try {
      // 1. Intentar obtener datos del backend primero
      console.log('Obteniendo datos del usuario desde el backend...');
      const response = await this.apiService.getCurrentUser();
      
      if (response && response.success && response.data) {
        console.log('Datos obtenidos del backend:', response.data);
        this.userName = response.data.name || 'Usuario';
        this.userEmail = response.data.email || 'correo@ejemplo.com';
        this.userRole = response.data.role || 'usuario';
        
        if (showDebug) {
          console.log('Perfil cargado desde backend:', {
            nombre: this.userName,
            email: this.userEmail,
            rol: this.userRole
          });
        }
        return;
      }
    } catch (error) {
      console.warn('Error al obtener datos del backend, usando localStorage como respaldo:', error);
    }

    // 2. Respaldo: usar datos del localStorage
    const userId = localStorage.getItem('user_id');
    const userName = localStorage.getItem('user_name');
    const userEmail = localStorage.getItem('user_email');
    const userRole = localStorage.getItem('user_role');
    
    if (userId && userName && userEmail) {
      console.log('Usando datos de localStorage como respaldo');
      this.userName = userName;
      this.userEmail = userEmail;
      this.userRole = userRole === 'user' ? 'usuario' : userRole;
      
      if (showDebug) {
        console.log('Perfil cargado desde localStorage:', {
          id: userId,
          nombre: this.userName,
          email: this.userEmail,
          rol: this.userRole
        });
      }
      return;
    }
    
    // 2. Intentar obtener datos del objeto user_data
    const userData = localStorage.getItem('user_data');
    let user: any = null;
    
    if (userData) {
      try {
        user = JSON.parse(userData);
        console.log('Datos de usuario encontrados en localStorage:', user);
        
        // Asignar los datos del usuario
        this.userName = user.name || '';
        this.userEmail = user.email || null;
        this.userRole = user.role === 'user' ? 'usuario' : user.role || null;
        
        if (showDebug) {
          console.log('Perfil cargado con datos de user_data:', {
            nombre: this.userName,
            email: this.userEmail,
            rol: this.userRole
          });
        }
        return;
      } catch (error) {
        console.error('Error al parsear datos de usuario:', error);
      }
    } else {
      console.warn('No se encontraron datos de usuario en localStorage');
    }
    
    // 3. Intentar obtener datos del token (último recurso)
    console.log('Obteniendo datos del usuario desde el token...');
    const token = localStorage.getItem('auth_token');
    
    if (!token) {
      console.warn('No hay token de autenticación. El usuario podría necesitar iniciar sesión nuevamente.');
      
      if (showDebug) {
        this.showAlert(
          'Sesión no válida', 
          'No se encontró información de sesión válida. Por favor, inicie sesión nuevamente.'
        );
      }
      return;
    }
    
    // Intentar obtener datos del servicio API
    this.userName = this.apiService.getUserName() || 'Usuario';
    this.userEmail = this.apiService.getUserEmail() || 'correo@ejemplo.com';
    this.userRole = this.apiService.getUserRole() || 'usuario';
    
    if (showDebug) {
      console.log('Datos obtenidos del servicio API:', {
        nombre: this.userName,
        email: this.userEmail,
        rol: this.userRole
      });
    }
    
    // Asegurarse de que el nombre no esté vacío
    if (!this.userName || this.userName === 'Usuario') {
      // Si no hay nombre, intentar obtener desde el correo electrónico
      if (this.userEmail) {
        // Extraer la parte del nombre del correo electrónico (antes del @)
        const emailName = this.userEmail.split('@')[0];
        // Capitalizar primera letra y formatear el resto
        this.userName = emailName.charAt(0).toUpperCase() + 
                        emailName.slice(1).replace(/[._-]/g, ' ');
      } else {
        this.userName = 'Usuario';
      }
    }
    
    // Si aún hay problemas con los datos, mostrar una alerta de depuración
    if (showDebug && (!this.userName || !this.userEmail || !this.userRole)) {
      this.showDebugInfo();
    }
  }

  // Obtiene el icono basado en el rol del usuario
  getRoleIcon(): string {
    switch (this.userRole) {
      case 'admin':
        return 'shield-outline';
      case 'auditor':
        return 'eye-outline';
      case 'usuario':
      default:
        return 'person-outline';
    }
  }

  // Obtiene el color basado en el rol del usuario
  getRoleColor(): string {
    switch (this.userRole) {
      case 'admin':
        return 'danger';
      case 'auditor':
        return 'warning';
      case 'usuario':
      default:
        return 'primary';
    }
  }

  // Obtiene el nombre a mostrar del rol
  getRoleDisplayName(): string {
    switch (this.userRole) {
      case 'admin':
        return 'Administrador';
      case 'auditor':
        return 'Auditor';
      case 'usuario':
        return 'Usuario';
      default:
        return 'Usuario';
    }
  }

  // Verifica si el usuario tiene un permiso específico
  hasPermission(permission: string): boolean {
    switch (this.userRole) {
      case 'admin':
        return true; // Admin tiene todos los permisos
      case 'usuario':
        // Usuario puede ver inventario, gestionar categorías y editar productos
        return ['view', 'manage_categories', 'edit_products', 'inventory_movements'].includes(permission);
      case 'auditor':
        // Auditor solo puede ver
        return permission === 'view';
      default:
        return false;
    }
  }
  
  // Mostrar información de depuración
  async showDebugInfo() {
    // Recopilar toda la información de localStorage
    let debugInfo = 'Datos en localStorage:\n\n';
    
    // Listar todas las claves relevantes
    const keys = ['auth_token', 'user_role', 'user_data', 'user_id', 'user_name', 'user_email'];
    keys.forEach(key => {
      const value = localStorage.getItem(key);
      if (value) {
        if (key === 'auth_token') {
          debugInfo += `${key}: ${value.substring(0, 20)}...\n\n`;
        } else {
          try {
            // Intentar parsear JSON
            const parsed = JSON.parse(value);
            debugInfo += `${key}: ${JSON.stringify(parsed, null, 2)}\n\n`;
          } catch {
            // Si no es JSON, mostrar como texto
            debugInfo += `${key}: ${value}\n\n`;
          }
        }
      } else {
        debugInfo += `${key}: No encontrado\n\n`;
      }
    });
    
    // Añadir datos actuales del componente
    debugInfo += '\nDatos actuales del componente:\n\n';
    debugInfo += `userName: ${this.userName}\n`;
    debugInfo += `userEmail: ${this.userEmail}\n`;
    debugInfo += `userRole: ${this.userRole}\n`;
    
    // Mostrar alerta con la información
    const alert = await this.alertCtrl.create({
      header: 'Información de Depuración',
      message: `<pre style="text-align: left; overflow-x: auto; white-space: pre-wrap;">${debugInfo}</pre>`,
      buttons: ['Cerrar'],
      cssClass: 'debug-alert'
    });
    
    await alert.present();
  }
  
  // Mostrar una alerta al usuario
  async showAlert(header: string, message: string) {
    const alert = await this.alertCtrl.create({
      header,
      message,
      buttons: ['Aceptar']
    });
    
    await alert.present();
  }
  
  // Mostrar un toast al usuario
  async showToast(message: string, color: string = 'primary') {
    const toast = await this.toastCtrl.create({
      message,
      duration: 2000,
      color,
      position: 'bottom'
    });
    
    await toast.present();
  }

  // Cerrar sesión
  logout() {
    // Antes de cerrar sesión, mostrar una alerta de confirmación
    this.alertCtrl.create({
      header: 'Cerrar Sesión',
      message: '¿Está seguro que desea cerrar su sesión?',
      buttons: [
        {
          text: 'Cancelar',
          role: 'cancel'
        },
        {
          text: 'Cerrar Sesión',
          handler: () => {
            // Cerrar sesión y redirigir al login
            this.apiService.logout();
            this.showToast('Sesión cerrada correctamente', 'success');
            this.router.navigate(['/login']);
          }
        }
      ]
    }).then(alert => alert.present());
  }
}
