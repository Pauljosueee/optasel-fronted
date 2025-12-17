import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormGroup, FormBuilder, Validators } from '@angular/forms';
import { IonicModule, AlertController, LoadingController, ToastController, ModalController } from '@ionic/angular';
import { ApiService } from '../../services/api';
import { addIcons } from 'ionicons';
import { 
  shield, trash, informationCircleOutline, refresh, 
  person, personCircle, personAddOutline, shieldOutline,
  mailOutline, lockClosedOutline, saveOutline, closeOutline 
} from 'ionicons/icons';

@Component({
  selector: 'app-users',
  templateUrl: './users.page.html',
  styleUrls: ['./users.page.scss'],
  standalone: true,
  imports: [IonicModule, CommonModule, FormsModule, ReactiveFormsModule]
})
export class UsersPage implements OnInit {
  users: any[] = [];
  loading = false;
  error: string | null = null;
  currentUserRole: string | null = null;
  currentUserId: number | null = null;

  constructor(
    private apiService: ApiService,
    private alertCtrl: AlertController,
    private loadingCtrl: LoadingController,
    private toastCtrl: ToastController,
    private fb: FormBuilder
  ) {
    addIcons({
      shield,
      trash,
      informationCircleOutline,
      refresh,
      person,
      personCircle,
      personAddOutline,
      shieldOutline,
      mailOutline,
      lockClosedOutline,
      saveOutline,
      closeOutline
    });
  }

  ngOnInit() {
    this.loadCurrentUserInfo();
    this.loadUsers();
  }

  loadCurrentUserInfo() {
    const payload = this.apiService.getTokenPayload();
    if (payload) {
      this.currentUserRole = this.apiService.getUserRole();
      this.currentUserId = Number(payload.sub); // Convertir el ID a número
    }
  }

  async loadUsers() {
    this.loading = true;
    this.error = null;

    const loading = await this.loadingCtrl.create({
      message: 'Cargando usuarios...'
    });
    await loading.present();

    this.apiService.getUsers().subscribe({
      next: (response) => {
        this.users = response.data;
        loading.dismiss();
        this.loading = false;
      },
      error: (err) => {
        console.error('Error al cargar usuarios:', err);
        this.error = err.error?.message || 'Error al cargar usuarios';
        loading.dismiss();
        this.loading = false;
        this.showToast('Error al cargar usuarios: ' + this.error, 'danger');
      }
    });
  }

  async viewUserDetails(user: any) {
    const alert = await this.alertCtrl.create({
      header: 'Detalles del Usuario',
      subHeader: user.name,
      message: `
        <p><strong>Email:</strong> ${user.email}</p>
        <p><strong>Rol:</strong> ${user.role === 'admin' ? 'Administrador' : 'Usuario'}</p>
        <p><strong>ID:</strong> ${user.id}</p>
        <p><strong>Fecha de registro:</strong> ${user.createdAt ? new Date(user.createdAt).toLocaleString() : 'No disponible'}</p>
      `,
      buttons: ['Cerrar']
    });

    await alert.present();
  }

  async confirmDelete(user: any) {
    // No permitir eliminar al usuario actual
    if (user.id === this.currentUserId) {
      this.showToast('No puedes eliminar tu propia cuenta', 'warning');
      return;
    }

    let confirmMessage = `¿Estás seguro de que deseas eliminar al usuario ${user.name}?`;
    
    // Mensaje especial para eliminar administradores
    if (user.role === 'admin') {
      confirmMessage = `ADVERTENCIA: Estás a punto de eliminar a un ADMINISTRADOR (${user.name}).
      
      Eliminar un administrador puede afectar la gestión del sistema.
      
      ¿Estás completamente seguro de que deseas continuar?`;
    }

    const alert = await this.alertCtrl.create({
      header: user.role === 'admin' ? '⚠️ Eliminar Administrador' : 'Confirmar eliminación',
      message: confirmMessage,
      buttons: [
        {
          text: 'Cancelar',
          role: 'cancel'
        },
        {
          text: 'Eliminar',
          role: 'destructive',
          handler: () => {
            this.deleteUser(user.id);
          }
        }
      ]
    });

    await alert.present();
  }

  async deleteUser(id: number) {
    const loading = await this.loadingCtrl.create({
      message: 'Eliminando usuario...'
    });
    await loading.present();

    this.apiService.deleteUser(id).subscribe({
      next: (response) => {
        loading.dismiss();
        
        // Verificar si estamos eliminando al administrador por defecto
        const deletedUser = this.users.find(u => u.id === id);
        if (deletedUser && deletedUser.email === 'admin@opsatel.com') {
          // Marcar que hemos eliminado al administrador por defecto
          localStorage.setItem('custom_admin_created', 'true');
          this.showToast('Administrador por defecto eliminado correctamente', 'success');
        } else {
          this.showToast('Usuario eliminado correctamente', 'success');
        }
        
        // Recargar la lista de usuarios
        this.loadUsers();
      },
      error: (err) => {
        loading.dismiss();
        console.error('Error al eliminar usuario:', err);
        const errorMsg = err.error?.message || 'Error al eliminar usuario';
        this.showToast('Error: ' + errorMsg, 'danger');
      }
    });
  }

  async showToast(message: string, color: 'success' | 'danger' | 'warning' = 'success') {
    const toast = await this.toastCtrl.create({
      message,
      duration: 3000,
      color,
      position: 'bottom'
    });
    await toast.present();
  }

  // Determina si el usuario es administrador
  isAdmin(role: string): boolean {
    return role === 'admin';
  }

  // Determina si el usuario es el usuario actual
  isCurrentUser(id: number): boolean {
    return id === this.currentUserId;
  }
  
  // Mostrar modal para agregar un nuevo usuario o administrador
  async showAddUserModal(role: 'usuario' | 'admin') {
    const alert = await this.alertCtrl.create({
      header: role === 'admin' ? 'Agregar Administrador' : 'Agregar Usuario',
      cssClass: 'add-user-alert',
      inputs: [
        {
          name: 'name',
          type: 'text',
          placeholder: 'Nombre completo',
          attributes: {
            autocomplete: 'name',
            required: 'true'
          }
        },
        {
          name: 'email',
          type: 'email',
          placeholder: 'Correo electrónico',
          attributes: {
            autocomplete: 'email',
            required: 'true'
          }
        },
        {
          name: 'password',
          type: 'password',
          placeholder: 'Contraseña (mín. 6 caracteres)',
          attributes: {
            autocomplete: 'new-password',
            required: 'true',
            minlength: '6'
          }
        }
      ],
      buttons: [
        {
          text: 'Cancelar',
          role: 'cancel'
        },
        {
          text: 'Guardar',
          handler: (data) => {
            if (!data.name || !data.email || !data.password) {
              this.showToast('Todos los campos son obligatorios', 'warning');
              return false;
            }
            
            if (data.password.length < 6) {
              this.showToast('La contraseña debe tener al menos 6 caracteres', 'warning');
              return false;
            }
            
            this.addNewUser({
              name: data.name,
              email: data.email,
              password: data.password,
              role: role
            });
            return true;
          }
        }
      ]
    });

    await alert.present();
  }
  
  // Agregar un nuevo usuario al sistema
  async addNewUser(userData: any) {
    const loading = await this.loadingCtrl.create({
      message: `Creando ${userData.role === 'admin' ? 'administrador' : 'usuario'}...`
    });
    await loading.present();
    
    // Normalizar datos de usuario
    const normalizedUserData = {
      ...userData,
      email: userData.email.toLowerCase().trim(), // Asegurar email en minúsculas y sin espacios
      name: userData.name.trim(),
      role: userData.role === 'admin' ? 'admin' : 'usuario' // Asegurar rol correcto
    };
    
    console.log('Creando usuario normalizado:', normalizedUserData);
    
    this.apiService.register(normalizedUserData).subscribe({
      next: (response) => {
        loading.dismiss();
        
        // Guardar los datos específicos del usuario creado localmente
        // para evitar mezclarlos con los del usuario administrador actual
        if (response && response.data) {
          const newUserData = response.data;
          console.log('Usuario creado exitosamente:', newUserData);
        }
        
        this.showToast(
          `${normalizedUserData.role === 'admin' ? 'Administrador' : 'Usuario'} creado correctamente`, 
          'success'
        );
        this.loadUsers(); // Recargar la lista de usuarios
      },
      error: (err) => {
        loading.dismiss();
        console.error('Error al crear usuario:', err);
        let errorMsg = err.error?.message || 'Error al crear usuario';
        
        // Mensajes de error más específicos
        if (err.error?.statusCode === 409 || errorMsg.includes('existe') || errorMsg.includes('duplicate')) {
          errorMsg = 'El correo electrónico ya está registrado';
        }
        
        this.showToast('Error: ' + errorMsg, 'danger');
      }
    });
  }
}
