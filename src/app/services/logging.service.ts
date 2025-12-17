import { Injectable } from '@angular/core';
import { ApiService } from './api';
import { EventBusService } from './event-bus.service';

@Injectable({
  providedIn: 'root'
})
export class LoggingService {

  constructor(
    private apiService: ApiService,
    private eventBus: EventBusService
  ) {}

  // Método para crear logs automáticamente
  async log(logData: {
    action: 'CREATE' | 'UPDATE' | 'DELETE' | 'REMOVE' | 'LOGIN' | 'LOGOUT' | 'VIEW';
    entity: 'PRODUCT' | 'CATEGORY' | 'USER' | 'INVENTORY' | 'SYSTEM';
    entityId?: number;
    entityName?: string;
    description: string;
    details?: any;
  }): Promise<void> {
    try {
      // Creando log de auditoría
      
      // Intentar enviar al backend primero
      this.apiService.createLog(logData).subscribe({
        next: (response) => {
          console.log('✅ Log registrado en backend:', response);
          // Notificar que se actualizó un log
          this.eventBus.notifyLogUpdate();
        },
        error: (error) => {
          // Si falla el backend, guardarlo localmente como backup
          console.warn('⚠️ Backend no disponible, guardando log localmente:', error);
          this.saveLogLocally(logData);
          // Notificar que se actualizó un log (aunque sea local)
          this.eventBus.notifyLogUpdate();
        }
      });
    } catch (error) {
      // Fallback a localStorage
      console.warn('💥 Error inesperado, guardando log localmente:', error);
      this.saveLogLocally(logData);
      // Notificar que se actualizó un log
      this.eventBus.notifyLogUpdate();
    }
  }

  // Métodos específicos para diferentes acciones
  logProductCreated(product: any) {
    this.log({
      action: 'CREATE',
      entity: 'PRODUCT',
      entityId: product.id,
      entityName: product.name,
      description: `Producto creado: ${product.name} con stock inicial de ${product.stock} unidades`,
      details: {
        name: product.name,
        price: product.price,
        stock: product.stock,
        categoryId: product.categoryId,
        type: product.type
      }
    });
  }

  logProductUpdated(oldProduct: any, newProduct: any) {
    const changes = this.getProductChanges(oldProduct, newProduct);
    this.log({
      action: 'UPDATE',
      entity: 'PRODUCT',
      entityId: newProduct.id,
      entityName: newProduct.name,
      description: `Producto actualizado: ${newProduct.name} - ${changes.join(', ')}`,
      details: {
        oldData: oldProduct,
        newData: newProduct,
        changes: changes
      }
    });
  }

  logProductDeleted(product: any, reason?: string, notes?: string) {
    const description = reason 
      ? `Producto eliminado: ${product.name} (stock final: ${product.stock}) - Razón: ${reason}`
      : `Producto eliminado: ${product.name} (stock final: ${product.stock})`;
      
    this.log({
      action: 'DELETE',
      entity: 'PRODUCT',
      entityId: product.id,
      entityName: product.name,
      description: description,
      details: {
        ...product,
        deletionReason: reason,
        deletionNotes: notes
      }
    });
  }

  logProductRemoved(product: any, quantity: number, reason: string, notes?: string) {
    this.log({
      action: 'REMOVE',
      entity: 'PRODUCT',
      entityId: product.id,
      entityName: product.name,
      description: `Retiro de stock: ${quantity} unidades de ${product.name} - Razón: ${reason}`,
      details: {
        quantityRemoved: quantity,
        reason: reason,
        notes: notes,
        previousStock: product.stock + quantity,
        newStock: product.stock
      }
    });
  }

  logCategoryCreated(category: any) {
    this.log({
      action: 'CREATE',
      entity: 'CATEGORY',
      entityId: category.id,
      entityName: category.name,
      description: `Categoría creada: ${category.name}`,
      details: category
    });
  }

  logCategoryUpdated(oldCategory: any, newCategory: any) {
    this.log({
      action: 'UPDATE',
      entity: 'CATEGORY',
      entityId: newCategory.id,
      entityName: newCategory.name,
      description: `Categoría actualizada: ${newCategory.name}`,
      details: {
        oldData: oldCategory,
        newData: newCategory
      }
    });
  }

  logCategoryDeleted(category: any) {
    this.log({
      action: 'DELETE',
      entity: 'CATEGORY',
      entityId: category.id,
      entityName: category.name,
      description: `Categoría eliminada: ${category.name}`,
      details: category
    });
  }

  logUserCreated(user: any) {
    this.log({
      action: 'CREATE',
      entity: 'USER',
      entityId: user.id,
      entityName: user.name,
      description: `Usuario creado: ${user.name} con rol ${user.role}`,
      details: {
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  }

  logUserUpdated(oldUser: any, newUser: any) {
    this.log({
      action: 'UPDATE',
      entity: 'USER',
      entityId: newUser.id,
      entityName: newUser.name,
      description: `Usuario actualizado: ${newUser.name}`,
      details: {
        oldData: oldUser,
        newData: newUser
      }
    });
  }

  logUserDeleted(user: any) {
    this.log({
      action: 'DELETE',
      entity: 'USER',
      entityId: user.id,
      entityName: user.name,
      description: `Usuario eliminado: ${user.name} (${user.role})`,
      details: user
    });
  }

  logLogin(user: any) {
    this.log({
      action: 'LOGIN',
      entity: 'SYSTEM',
      description: `Inicio de sesión: ${user.name} (${user.role})`,
      details: {
        userId: user.id,
        userName: user.name,
        userRole: user.role,
        timestamp: new Date().toISOString()
      }
    });
  }

  logLogout(user: any) {
    this.log({
      action: 'LOGOUT',
      entity: 'SYSTEM',
      description: `Cierre de sesión: ${user.name} (${user.role})`,
      details: {
        userId: user.id,
        userName: user.name,
        userRole: user.role,
        timestamp: new Date().toISOString()
      }
    });
  }

  // Método privado para detectar cambios en productos
  private getProductChanges(oldProduct: any, newProduct: any): string[] {
    const changes: string[] = [];
    
    if (oldProduct.name !== newProduct.name) {
      changes.push(`Nombre: "${oldProduct.name}" → "${newProduct.name}"`);
    }
    if (oldProduct.price !== newProduct.price) {
      changes.push(`Precio: $${oldProduct.price} → $${newProduct.price}`);
    }
    if (oldProduct.stock !== newProduct.stock) {
      changes.push(`Stock: ${oldProduct.stock} → ${newProduct.stock}`);
    }
    if (oldProduct.categoryId !== newProduct.categoryId) {
      changes.push(`Categoría modificada`);
    }
    if (oldProduct.description !== newProduct.description) {
      changes.push(`Descripción actualizada`);
    }
    
    return changes.length > 0 ? changes : ['Detalles actualizados'];
  }

  // Fallback para guardar logs localmente cuando el backend no esté disponible
  private saveLogLocally(logData: any) {
    try {
      const localLogs = JSON.parse(localStorage.getItem('offline_logs') || '[]');
      localLogs.push({
        ...logData,
        timestamp: new Date().toISOString(),
        id: Date.now() + Math.random(),
        isLocal: true
      });
      
      // Mantener solo los últimos 100 logs locales
      if (localLogs.length > 100) {
        localLogs.splice(0, localLogs.length - 100);
      }
      
      localStorage.setItem('offline_logs', JSON.stringify(localLogs));
      console.log('Log guardado localmente:', logData);
    } catch (error) {
      console.error('Error al guardar log localmente:', error);
    }
  }

  // Método para obtener logs locales cuando el backend no esté disponible
  getLocalLogs(): any[] {
    try {
      const logs = JSON.parse(localStorage.getItem('offline_logs') || '[]');
      console.log('📂 getLocalLogs() retornando:', logs.length, 'logs');
      return logs;
    } catch (error) {
      console.error('Error al obtener logs locales:', error);
      return [];
    }
  }

  // Sincronizar logs locales con el backend cuando esté disponible
  async syncLocalLogs() {
    const localLogs = this.getLocalLogs();
    if (localLogs.length === 0) return;

    console.log(`Sincronizando ${localLogs.length} logs locales...`);
    
    for (const log of localLogs) {
      try {
        await this.apiService.createLog(log).toPromise();
      } catch (error) {
        console.warn('Error al sincronizar log:', log, error);
      }
    }

    // Limpiar logs locales después de sincronizar
    localStorage.removeItem('offline_logs');
    console.log('Logs locales sincronizados y limpiados');
  }
}