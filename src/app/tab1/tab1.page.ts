import { Component, inject, OnInit, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { 
  IonHeader, 
  IonToolbar, 
  IonTitle, 
  IonContent, 
  IonCard, 
  IonCardContent,
  IonButton,
  IonList,
  IonItem,
  IonLabel,
  LoadingController,
  ToastController,
  AlertController,
  ModalController,
  IonInput,
  IonSelect,
  IonSelectOption,
  IonSpinner,
  IonIcon,
  IonBadge,
  IonChip,
  IonThumbnail,
  IonButtons,
  IonFab,
  IonFabButton
} from '@ionic/angular/standalone';
import { ApiService } from '../services/api';
import { BarcodeScannerService } from '../services/barcode-scanner.service';
import { LoggingService } from '../services/logging.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminOnlyDirective } from '../directives';
import { RouterLink } from '@angular/router';
import { addIcons } from 'ionicons';
import { 
  addOutline, 
  refreshOutline, 
  searchOutline, 
  eyeOutline, 
  createOutline, 
  trashOutline,
  personOutline,
  shieldCheckmarkOutline,
  informationCircleOutline,
  peopleOutline,
  people,
  imageOutline,
  barcodeOutline,
  pricetagOutline,
  cubeOutline,
  saveOutline,
  closeOutline,
} from 'ionicons/icons';
import { ProductModalComponent } from './product-modal/product-modal.component';

@Component({
  selector: 'app-tab1',
  templateUrl: 'tab1.page.html',
  styleUrls: ['tab1.page.scss'],
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    IonHeader, 
    IonToolbar, 
    IonTitle, 
    IonContent, 
    IonCard, 
    IonCardContent,
    IonButton,
    IonList,
    IonItem,
    IonLabel,
    IonInput,
    IonSelect,
    IonSelectOption,
    IonSpinner,
    IonIcon,
    IonBadge,
    IonChip,
    IonButtons,
    IonFab,
    IonFabButton,
    AdminOnlyDirective
  ],
})
export class Tab1Page implements OnInit {
  private apiService = inject(ApiService);
  private loggingService = inject(LoggingService);
  private loadingController = inject(LoadingController);
  private toastController = inject(ToastController);
  private alertController = inject(AlertController);
  private modalController = inject(ModalController);

  // Propiedades para control de UI
  loading = false;
  userRole = '';
  
  // Datos del inventario
  products: any[] = [];
  categories: any[] = [];
  
  // Filtros
  searchText = '';
  selectedCategory = '';
  
  // Datos originales sin filtrar
  allProducts: any[] = [];

  constructor() {
    addIcons({ 
      addOutline, 
      refreshOutline, 
      searchOutline, 
      eyeOutline, 
      createOutline, 
      trashOutline,
      personOutline,
      shieldCheckmarkOutline,
      informationCircleOutline,
      peopleOutline,
      people,
      imageOutline,
      pricetagOutline,
      cubeOutline,
      saveOutline,
      closeOutline
    });
  }

  ngOnInit() {
    // Obtener el rol del usuario actual
    this.userRole = this.apiService.getUserRole() || 'usuario';
    console.log('Rol del usuario:', this.userRole);
    
    // Solo cargar datos si el usuario está autenticado
    this.apiService.isAuthenticated().subscribe(isAuth => {
      if (isAuth) {
        // Cargar datos del inventario
        this.refreshInventory();
      }
    });
  }

  async refreshInventory() {
    this.loading = true;
    
    try {
      // Cargar categorías
      const categoriesResponse = await this.loadCategories();
      this.categories = categoriesResponse.data || [];
      
      // Cargar productos
      const productsResponse = await this.loadProducts();
      this.allProducts = productsResponse.data || [];
      this.products = [...this.allProducts];
      
      // Enriquecer productos con nombre de categoría
      this.enrichProductsWithCategoryNames();
      
      // Mostrar toast de éxito
      this.showToast('Inventario actualizado correctamente', 'success');
    } catch (error) {
      console.error('Error al cargar inventario:', error);
      this.showToast('Error al cargar el inventario', 'danger');
    } finally {
      this.loading = false;
    }
  }
  
  // Cargar categorías de forma asíncrona
  private loadCategories(): Promise<any> {
    return new Promise((resolve, reject) => {
      this.apiService.getCategories().subscribe({
        next: (response) => resolve(response),
        error: (error) => reject(error)
      });
    });
  }
  
  // Cargar productos de forma asíncrona
  private loadProducts(): Promise<any> {
    return new Promise((resolve, reject) => {
      this.apiService.getProducts().subscribe({
        next: (response) => resolve(response),
        error: (error) => reject(error)
      });
    });
  }
  
  // Enriquecer productos con nombres de categoría
  private enrichProductsWithCategoryNames() {
    // Crear un mapa de categorías para acceso rápido
    const categoryMap = new Map(
      this.categories.map(cat => [cat.id, cat.name])
    );
    
    // Agregar nombre de categoría a cada producto
    this.allProducts.forEach(product => {
      product.categoryName = product.categoryId ? 
        categoryMap.get(product.categoryId) || 'Sin categoría' : 
        'Sin categoría';
    });
    
    // Aplicar el mismo enriquecimiento a los productos filtrados
    this.products.forEach(product => {
      product.categoryName = product.categoryId ? 
        categoryMap.get(product.categoryId) || 'Sin categoría' : 
        'Sin categoría';
    });
  }
  
  // Mostrar modal para agregar producto al inventario (solo admin)
  async showAddInventoryModal(scannedBarcode?: string) {
    if (this.userRole !== 'admin') {
      this.showToast('No tiene permisos para agregar productos', 'warning');
      return;
    }

    const modal = await this.modalController.create({
      component: ProductModalComponent,
      componentProps: { 
        scannedBarcode: scannedBarcode || '',
        onProductCreated: (productData: any) => {
          console.log('=== CALLBACK RECIBIDO ===');
          console.log('Datos del producto:', productData);
          this.createProduct(productData);
        }
      },
    });

    await modal.present();

    console.log('=== ESPERANDO QUE EL MODAL SE CIERRE ===');
    
    const { data, role } = await modal.onDidDismiss();
    
    console.log('=== MODAL DISMISSED ===');
    console.log('Modal role:', role);
    console.log('Modal data:', data);
    console.log('Modal cerrado con:', { data, role });

    // DESHABILITADO: El callback ya maneja la creación del producto
    // No llamar createProduct aquí para evitar duplicación
    
    /* 
    if (role === 'confirm' && data) {
      console.log('Llamando createProduct con:', data);
      this.createProduct(data);
    } else {
      console.log('Modal cancelado o sin datos');
    }
    */
    
    console.log('onDidDismiss: No se ejecuta createProduct aquí, el callback ya lo manejó');
  }
  
  // Crear un nuevo producto
  createProduct(productData: any) {
    console.log('=== CREANDO PRODUCTO ===');
    console.log('Datos recibidos:', productData);
    
    this.apiService.createProduct(productData).subscribe({
      next: (response) => {
        console.log('Respuesta del servidor:', response);
        if (response.success) {
          this.showToast('Producto creado con éxito', 'success');
          this.refreshInventory(); // Recargar la lista de productos
        } else {
          this.showToast(response.message || 'Error al crear el producto', 'danger');
        }
      },
      error: (error) => {
        console.error('Error al crear producto:', error);
        this.showToast(error.error?.message || 'Error de conexión al crear.', 'danger');
      }
    });
  }

  // Editar producto (solo admin)
  async editProduct(product: any) {
    if (this.userRole !== 'admin') {
      this.showToast('No tiene permisos para editar productos', 'warning');
      return;
    }

    const modal = await this.modalController.create({
      component: ProductModalComponent,
      componentProps: {
        product: { ...product }, // Enviar una copia para evitar mutaciones
        isEditing: true,
      },
    });

    await modal.present();

    const { data, role } = await modal.onDidDismiss();

    if (role === 'confirm') {
      this.updateProduct(product.id, data);
    }
  }
  
  // Actualizar un producto existente
  updateProduct(id: number, productData: any) {
    this.apiService.updateProduct(id, productData).subscribe({
      next: (response) => {
        if (response.success) {
          this.showToast('Producto actualizado con éxito', 'success');
          this.refreshInventory(); // Recargar la lista de productos
        } else {
          this.showToast(response.message || 'Error al actualizar el producto', 'danger');
        }
      },
      error: (error) => {
        console.error('Error al actualizar producto:', error);
        this.showToast(error.error?.message || 'Error de conexión al actualizar.', 'danger');
      }
    });
  }
  
  // Ver detalles de un producto (todos los usuarios)
  async viewProductDetails(product: any) {
    const alert = await this.alertController.create({
      header: product.name,
      subHeader: product.categoryName,
      message: `
        <p><strong>Descripción:</strong> ${product.description || 'Sin descripción'}</p>
        <p><strong>Precio:</strong> $${product.price || 0}</p>
        <p><strong>Stock actual:</strong> ${product.stock || 0} unidades</p>
        <p><strong>Código:</strong> ${product.code || 'No disponible'}</p>
      `,
      buttons: ['Cerrar']
    });
    
    await alert.present();
  }
  
  // Abrir modal de retiro/eliminación de producto (solo admin)
  async openRemoveProductModal(product: any) {
    if (this.userRole !== 'admin') {
      this.showToast('No tiene permisos para retirar productos', 'warning');
      return;
    }

    try {
      console.log('=== ABRIENDO MODAL DE RETIRO DESDE INVENTARIO ===');
      console.log('Producto seleccionado:', product);

      // Cargar dinámicamente el modal desde tab3
      const { RemoveProductModalComponent } = await import('../tab3/remove-product-modal/remove-product-modal.component');

      const modal = await this.modalController.create({
        component: RemoveProductModalComponent,
        componentProps: {
          product: product,
          onClose: (data?: any, role?: string) => {
            console.log('Cerrando modal con:', { data, role });
            modal.dismiss(data, role);
          }
        },
        showBackdrop: true,
        backdropDismiss: false
      });

      modal.onDidDismiss().then((result) => {
        console.log('Modal cerrado con resultado:', result);
        if (result.role === 'confirm' && result.data) {
          this.processProductRemoval(result.data);
        }
      });

      await modal.present();
    } catch (error) {
      console.error('Error al abrir modal de retiro:', error);
      this.showToast('Error al abrir el modal de retiro', 'danger');
    }
  }

  // Procesar el retiro del producto (completo o parcial)
  async processProductRemoval(removalData: any) {
    // Obtener el producto antes del retiro para el logging
    const product = this.products.find(p => p.id === removalData.productId);

    const loading = await this.loadingController.create({
      message: removalData.willDeleteCompletely ? 'Eliminando producto...' : 'Retirando stock...'
    });
    await loading.present();

    if (removalData.willDeleteCompletely) {
      // Eliminar completamente el producto
      this.apiService.deleteProduct(removalData.productId).subscribe({
        next: (response) => {
          loading.dismiss();
          
          if (response && response.success) {
            // Registrar la eliminación completa en los logs CON la razón y notas
            if (product) {
              this.loggingService.logProductDeleted(product, removalData.reason, removalData.notes);
            }

            this.showToast('Producto eliminado completamente', 'success');
            this.loadProducts(); // Recargar la lista
          } else {
            this.showToast('Error al eliminar el producto: ' + (response.message || 'Error desconocido'), 'danger');
          }
        },
        error: (error) => {
          loading.dismiss();
          console.error('🚨 Error completo al eliminar producto:', error);
          console.error('🚨 Status:', error.status);
          console.error('🚨 Status Text:', error.statusText);
          console.error('🚨 Error Body:', error.error);
          
          let errorMessage = 'Error desconocido en el servidor';
          
          if (error.status === 400) {
            errorMessage = `Error 400: ${error.error?.message || 'Solicitud incorrecta'}`;
          } else if (error.status === 404) {
            errorMessage = 'Error 404: Producto no encontrado';
          } else if (error.status === 500) {
            errorMessage = 'Error 500: Error interno del servidor';
          } else if (error.error?.message) {
            errorMessage = error.error.message;
          }
          
          this.showToast('Error al eliminar: ' + errorMessage, 'danger');
        }
      });
    } else {
      // Retiro parcial de stock
      const removalPayload = {
        quantity: removalData.quantity,
        reason: removalData.reason,
        notes: removalData.notes
      };

      this.apiService.removeProductQuantity(removalData.productId, removalPayload).subscribe({
        next: (response) => {
          loading.dismiss();
          
          // Registrar el retiro parcial en los logs
          if (product) {
            this.loggingService.logProductRemoved(
              product, 
              removalData.quantity, 
              removalData.reason, 
              removalData.notes
            );
          }
          
          this.showToast(`Stock reducido en ${removalData.quantity} unidades`, 'success');
          this.loadProducts(); // Recargar la lista
        },
        error: (error) => {
          loading.dismiss();
          console.error('Error al retirar stock:', error);
          this.showToast('Error al retirar stock: ' + (error.error?.message || 'Error en el servidor'), 'danger');
        }
      });
    }
  }
  
  // Aplicar filtros de búsqueda
  applyFilters() {
    // Restaurar los productos desde el conjunto completo
    let filteredProducts = [...this.allProducts];
    
    // Filtrar por texto de búsqueda si existe
    if (this.searchText) {
      const searchLower = this.searchText.toLowerCase();
      filteredProducts = filteredProducts.filter(product => 
        product.name.toLowerCase().includes(searchLower) || 
        (product.description && product.description.toLowerCase().includes(searchLower)) ||
        (product.code && product.code.toLowerCase().includes(searchLower))
      );
    }
    
    // Filtrar por categoría si se ha seleccionado
    if (this.selectedCategory) {
      filteredProducts = filteredProducts.filter(product => 
        product.categoryId === this.selectedCategory
      );
    }
    
    // Actualizar la lista mostrada
    this.products = filteredProducts;
  }
  
  // Limpiar todos los filtros
  clearFilters() {
    this.searchText = '';
    this.selectedCategory = '';
    this.products = [...this.allProducts];
  }
  
  // Utilidad para mostrar toasts
  async showToast(message: string, color: string = 'primary') {
    const toast = await this.toastController.create({
      message,
      duration: 2000,
      color,
      position: 'bottom'
    });
    
    await toast.present();
  }
}
