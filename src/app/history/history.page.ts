import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonButton,
  IonIcon, IonCard, IonCardHeader, IonCardTitle, IonCardContent,
  IonGrid, IonRow, IonCol, IonSelect,
  IonSelectOption, IonItem, IonLabel, IonSpinner, IonRefresher,
  IonRefresherContent, IonInfiniteScroll, IonInfiniteScrollContent,
  IonSearchbar, IonChip, IonAvatar, LoadingController, ToastController,
  IonPopover, AlertController, IonDatetime, IonModal
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  refreshOutline, searchOutline, filterOutline, downloadOutline,
  timeOutline, personOutline, createOutline, trashOutline, addOutline,
  eyeOutline, settingsOutline, calendarOutline, checkmarkCircleOutline,
  closeCircleOutline, warningOutline, informationCircleOutline, documentTextOutline
} from 'ionicons/icons';
import { ApiService } from '../services/api';
import { LoggingService } from '../services/logging.service';
import { EventBusService } from '../services/event-bus.service';
import { Subscription } from 'rxjs';
import { Router } from '@angular/router';

interface LogEntry {
  id: number;
  action: string;
  entity: string;
  entityId?: number;
  entityName?: string;
  description: string;
  userId: number;
  userName: string;
  userRole: string;
  timestamp: string;
  details?: any;
  ipAddress?: string;
  userAgent?: string;
}

interface LogFilter {
  userId?: number;
  action?: string;
  entity?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
}

@Component({
  selector: 'app-history',
  templateUrl: './history.page.html',
  styleUrls: ['./history.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonButton,
    IonIcon, IonCard, IonCardHeader, IonCardTitle, IonCardContent,
    IonGrid, IonRow, IonCol, IonSelect,
    IonSelectOption, IonItem, IonLabel, IonSpinner, IonRefresher,
    IonRefresherContent, IonInfiniteScroll, IonInfiniteScrollContent,
    IonSearchbar, IonChip, IonAvatar, IonPopover, IonDatetime
  ]
})
export class HistoryPage implements OnInit, OnDestroy {
  logs: LogEntry[] = [];
  filteredLogs: LogEntry[] = [];
  users: any[] = [];
  loading = false;
  searchTerm = '';
  
  // Filtros
  filters: LogFilter = {};
  showFilters = false;
  
  // Filtros de fecha
  selectedMonth = new Date().toISOString().slice(0, 7); // YYYY-MM formato para el mes actual
  showCalendar = false;
  selectedDate = new Date().toISOString();
  
  // Helper para el template
  objectKeys = Object.keys;
  
  // Opciones de filtro (excluyendo LOGOUT)
  actionOptions = [
    { value: 'CREATE', label: 'Crear', color: 'success', icon: 'add-outline' },
    { value: 'UPDATE', label: 'Actualizar', color: 'primary', icon: 'create-outline' },
    { value: 'DELETE', label: 'Eliminar', color: 'danger', icon: 'trash-outline' },
    { value: 'REMOVE', label: 'Retirar Stock', color: 'warning', icon: 'warning-outline' },
    { value: 'LOGIN', label: 'Iniciar Sesión', color: 'tertiary', icon: 'person-outline' }
  ];
  
  entityOptions = [
    { value: 'PRODUCT', label: 'Productos', icon: 'cube-outline' },
    { value: 'CATEGORY', label: 'Categorías', icon: 'folder-outline' },
    { value: 'USER', label: 'Usuarios', icon: 'person-outline' },
    { value: 'INVENTORY', label: 'Inventario', icon: 'list-outline' },
    { value: 'SYSTEM', label: 'Sistema', icon: 'settings-outline' }
  ];

  private subscriptions: Subscription = new Subscription();

  constructor(
    private apiService: ApiService,
    private loggingService: LoggingService,
    private eventBus: EventBusService,
    private loadingCtrl: LoadingController,
    private toastCtrl: ToastController
  ) {
    addIcons({
      refreshOutline, searchOutline, filterOutline, downloadOutline,
      timeOutline, personOutline, createOutline, trashOutline, addOutline,
      eyeOutline, settingsOutline, calendarOutline, checkmarkCircleOutline,
      closeCircleOutline, warningOutline, informationCircleOutline, documentTextOutline
    });
  }

  ngOnInit() {
    // Limpiar logs locales de demostración para usar solo backend
    localStorage.removeItem('offline_logs');
    // Logs locales de demostración eliminados
    
    // Establecer filtros de fecha por defecto (mes actual)
    this.setDefaultDateFilters();
    
    this.loadInitialData();
    
    // Suscribirse a las actualizaciones de logs
    this.subscriptions.add(
      this.eventBus.logUpdate$.subscribe(() => {
        // Recibida notificación de actualización de logs
        this.loadLogs();
      })
    );
  }

  ngOnDestroy() {
    this.subscriptions.unsubscribe();
  }

  setDefaultDateFilters() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    
    // Primer día del mes actual
    this.filters.startDate = `${year}-${month}-01`;
    
    // Último día del mes actual
    const lastDay = new Date(year, now.getMonth() + 1, 0).getDate();
    this.filters.endDate = `${year}-${month}-${String(lastDay).padStart(2, '0')}`;
    
    // Filtros de fecha por defecto configurados
  }

  onMonthChange() {
    if (this.selectedMonth) {
      const [year, month] = this.selectedMonth.split('-');
      
      // Primer día del mes seleccionado
      this.filters.startDate = `${year}-${month}-01`;
      
      // Último día del mes seleccionado
      const lastDay = new Date(parseInt(year), parseInt(month), 0).getDate();
      this.filters.endDate = `${year}-${month}-${String(lastDay).padStart(2, '0')}`;
      
      // Mes cambiado
      this.loadLogs();
    }
  }

  onDateSelect() {
    if (this.selectedDate) {
      const date = new Date(this.selectedDate);
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      
      // Establecer filtros para el día específico
      this.filters.startDate = `${year}-${month}-${day}`;
      this.filters.endDate = `${year}-${month}-${day}`;
      
      // Día específico seleccionado
      this.showCalendar = false;
      this.loadLogs();
    }
  }

  toggleCalendar() {
    this.showCalendar = !this.showCalendar;
  }

  async loadInitialData() {
    await this.loadUsers();
    await this.loadLogs();
  }

  async loadUsers() {
    try {
      this.apiService.getUsers().subscribe({
        next: (response) => {
          if (response && response.success) {
            this.users = response.data;
          }
        },
        error: (error) => {
          console.error('Error al cargar usuarios:', error);
        }
      });
    } catch (error) {
      console.error('Error al cargar usuarios:', error);
    }
  }

  async loadLogs() {
    this.loading = true;
    
    try {
      // Cargando logs
      // Filtros aplicados
      
      // Primero intentar cargar logs del backend (prioridad)
      this.apiService.getLogs(this.filters).subscribe({
        next: (response) => {
          // Respuesta del backend exitosa
          if (response && response.success && response.data) {
            this.logs = response.data;
            // Logs cargados del backend
            
            // Si hay logs del backend, intentar sincronizar logs locales pendientes
            this.loggingService.syncLocalLogs().then(() => {
              // Logs locales sincronizados con backend
            });
          } else {
            // Backend no retornó datos válidos
            this.loadLocalLogsAsFallback();
          }
          this.applyFilters();
          this.loading = false;
        },
        error: (error) => {
          console.warn('❌ Backend no disponible:', error);
          this.loadLocalLogsAsFallback();
          this.loading = false;
        }
      });
    } catch (error) {
      console.error('💥 Error inesperado al cargar logs:', error);
      this.loadLocalLogsAsFallback();
      this.loading = false;
    }
  }

  private loadLocalLogsAsFallback() {
    // Cargando logs locales como fallback
    const localLogs = this.loggingService.getLocalLogs();
    this.logs = localLogs;
    // Logs locales cargados
    this.applyFilters();
  }

  async onRefresh(event: any) {
    await this.loadLogs();
    event.target.complete();
  }

  applyFilters() {
    this.filteredLogs = this.logs.filter(log => {
      // Filtrar movimientos de cerrar sesión
      if (log.action === 'LOGOUT') {
        return false;
      }

      // Filtro de búsqueda
      if (this.searchTerm && this.searchTerm.trim()) {
        const searchLower = this.searchTerm.toLowerCase();
        const matchesSearch = 
          log.description.toLowerCase().includes(searchLower) ||
          log.userName.toLowerCase().includes(searchLower) ||
          log.entityName?.toLowerCase().includes(searchLower) ||
          log.action.toLowerCase().includes(searchLower);
        
        if (!matchesSearch) return false;
      }

      // Filtro por fecha
      if (this.filters.startDate || this.filters.endDate) {
        const logDate = new Date(log.timestamp);
        const logDateStr = logDate.toISOString().split('T')[0]; // YYYY-MM-DD
        
        if (this.filters.startDate && logDateStr < this.filters.startDate) {
          return false;
        }
        
        if (this.filters.endDate && logDateStr > this.filters.endDate) {
          return false;
        }
      }

      // Filtro por usuario
      if (this.filters.userId && log.userId !== this.filters.userId) {
        return false;
      }

      // Filtro por acción
      if (this.filters.action && log.action !== this.filters.action) {
        return false;
      }

      // Filtro por entidad
      if (this.filters.entity && log.entity !== this.filters.entity) {
        return false;
      }

      return true;
    });
  }

  onSearchChange() {
    this.applyFilters();
  }

  toggleFilters() {
    this.showFilters = !this.showFilters;
  }

  clearFilters() {
    this.filters = {};
    this.searchTerm = '';
    this.setDefaultDateFilters(); // Volver al mes actual
    this.selectedMonth = new Date().toISOString().slice(0, 7);
    this.loadLogs();
  }

  getActionConfig(action: string) {
    return this.actionOptions.find(opt => opt.value === action) || 
           { value: action, label: action, color: 'medium', icon: 'help-outline' };
  }

  getEntityConfig(entity: string) {
    return this.entityOptions.find(opt => opt.value === entity) || 
           { value: entity, label: entity, icon: 'help-outline' };
  }

  formatTimestamp(timestamp: string): string {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffMins < 1) return 'Hace unos segundos';
    if (diffMins < 60) return `Hace ${diffMins} minutos`;
    if (diffHours < 24) return `Hace ${diffHours} horas`;
    if (diffDays < 7) return `Hace ${diffDays} días`;
    
    return date.toLocaleDateString('es-ES', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  async refreshLogs(event?: any) {
    await this.loadLogs();
    if (event) {
      event.target.complete();
    }
  }

  async exportLogs() {
    if (this.filteredLogs.length === 0) {
      this.showToast('No hay movimientos para exportar', 'warning');
      return;
    }

    const loading = await this.loadingCtrl.create({
      message: 'Generando PDF...',
      spinner: 'circular'
    });
    await loading.present();

    try {
      // Importar jsPDF dinámicamente
      const jsPDF = (await import('jspdf')).default;
      
      // Crear nuevo documento PDF
      const doc = new jsPDF();
      
      // Configurar fuente
      doc.setFont('helvetica');
      
      // Título del documento
      doc.setFontSize(20);
      doc.text('Historial de Movimientos', 105, 20, { align: 'center' });
      
      // Información del período
      const startDate = this.filters.startDate || 'Inicio';
      const endDate = this.filters.endDate || 'Fin';
      doc.setFontSize(12);
      doc.text(`Período: ${startDate} a ${endDate}`, 105, 30, { align: 'center' });
      
      // Fecha de generación
      const currentDate = new Date().toLocaleDateString('es-ES');
      const currentTime = new Date().toLocaleTimeString('es-ES');
      doc.text(`Generado el: ${currentDate} a las ${currentTime}`, 105, 40, { align: 'center' });
      
      // Total de movimientos
      doc.text(`Total de movimientos: ${this.filteredLogs.length}`, 105, 50, { align: 'center' });
      
      // Línea separadora
      doc.line(20, 55, 190, 55);
      
      let yPosition = 70;
      
      // Procesar cada movimiento
      this.filteredLogs.forEach((log, index) => {
        // Verificar si necesitamos nueva página
        if (yPosition > 260) {
          doc.addPage();
          yPosition = 20;
        }
        
        // Timestamp
        const timestamp = new Date(log.timestamp).toLocaleString('es-ES');
        doc.setFontSize(10);
        doc.text(`${timestamp}`, 20, yPosition);
        
        // Acción
        const actionConfig = this.getActionConfig(log.action);
        doc.setFontSize(12);
        doc.text(`${actionConfig.label}`, 20, yPosition + 8);
        
        // Entidad
        doc.setFontSize(10);
        doc.text(`${log.entityName || log.entity}`, 20, yPosition + 16);
        
        // Descripción (dividir en líneas si es muy larga)
        const description = log.description;
        const splitDescription = doc.splitTextToSize(description, 170);
        doc.text(splitDescription, 20, yPosition + 24);
        
        // Usuario
        doc.text(`Usuario: ${log.userName} (${log.userRole})`, 20, yPosition + 24 + (splitDescription.length * 4) + 4);
        
        // Línea separadora
        const nextY = yPosition + 24 + (splitDescription.length * 4) + 12;
        doc.line(20, nextY, 190, nextY);
        
        yPosition = nextY + 8;
      });
      
      // Generar nombre del archivo con fecha
      const timestamp = new Date().toISOString().slice(0, 16).replace('T', '_').replace(/:/g, '-');
      const fileName = `historial_movimientos_${startDate}_a_${endDate}_${timestamp}.pdf`;
      
      // Descargar el PDF
      doc.save(fileName);
      
      this.showToast('PDF descargado correctamente', 'success');
    } catch (error) {
      console.error('Error al generar PDF:', error);
      this.showToast('Error al generar el PDF', 'danger');
    } finally {
      await loading.dismiss();
    }
  }

  async loadMore(event: any) {
    // TODO: Implementar carga paginada
    setTimeout(() => {
      event.target.complete();
    }, 500);
  }

  private async showToast(message: string, color: string) {
    const toast = await this.toastCtrl.create({
      message,
      duration: 3000,
      color,
      position: 'top'
    });
    await toast.present();
  }

  // Método para crear logs de demostración si no hay datos
  private createDemoLogsIfNeeded() {
    const existingLogs = this.loggingService.getLocalLogs();
    // Logs existentes verificados
    
    if (existingLogs.length === 0) {
      // No hay logs existentes, creando logs de demostración
      
      // Crear algunos logs de ejemplo directamente
      const demoLogs = [
        {
          id: 1,
          action: 'LOGIN',
          entity: 'SYSTEM',
          entityId: 1,
          entityName: 'Sistema',
          description: 'Inicio de sesión: Administrador OPSATEL (admin)',
          userId: 1,
          userName: 'Administrador OPSATEL',
          userRole: 'admin',
          timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // Hace 2 horas
          details: {
            userId: 1,
            userName: 'Administrador OPSATEL',
            userRole: 'admin'
          },
          isLocal: true
        },
        {
          id: 2,
          action: 'CREATE',
          entity: 'PRODUCT',
          entityId: 15,
          entityName: 'Laptop Dell Inspiron',
          description: 'Producto creado: Laptop Dell Inspiron con stock inicial de 5 unidades',
          userId: 1,
          userName: 'Administrador OPSATEL',
          userRole: 'admin',
          timestamp: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString(), // Hace 1 hora
          details: {
            name: 'Laptop Dell Inspiron',
            price: 1299.99,
            stock: 5,
            categoryId: 2,
            type: 'individual'
          },
          isLocal: true
        },
        {
          id: 3,
          action: 'REMOVE',
          entity: 'PRODUCT',
          entityId: 15,
          entityName: 'Laptop Dell Inspiron',
          description: 'Retiro de stock: 2 unidades de Laptop Dell Inspiron - Razón: Venta a cliente',
          userId: 1,
          userName: 'Administrador OPSATEL',
          userRole: 'admin',
          timestamp: new Date(Date.now() - 30 * 60 * 1000).toISOString(), // Hace 30 minutos
          details: {
            quantityRemoved: 2,
            reason: 'Venta a cliente',
            notes: 'Cliente empresarial - Factura #12345',
            previousStock: 5,
            newStock: 3
          },
          isLocal: true
        }
      ];

      // Guardar los logs de demostración
      localStorage.setItem('offline_logs', JSON.stringify(demoLogs));
      // Logs de demostración creados
      // Guardados en localStorage como offline_logs
    } else {
      // Ya existen logs
    }
  }
}