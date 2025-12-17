import { Component, OnInit, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonButton, 
  IonIcon, IonSearchbar, IonList, IonItemSliding, IonItem, IonLabel, 
  IonBadge, IonItemOptions, IonItemOption, IonCard, IonCardContent, 
  IonSpinner, IonFab, IonFabButton, AlertController, LoadingController, 
  ToastController, ModalController
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { 
  folderOutline, folderOpenOutline, createOutline, trashOutline,
  addOutline, refreshOutline, searchOutline, cubeOutline
} from 'ionicons/icons';
import { ApiService } from '../services/api';

interface Category {
  id: number;
  name: string;
  description?: string;
  productCount?: number;
}

interface Product {
  id: number;
  name: string;
  description?: string;
  price: number;
  stock: number;
  barcode?: string;
  categoryId?: number;
  code?: string;
  type?: string;
}

@Component({
  selector: 'app-tab2',
  templateUrl: 'tab2.page.html',
  styleUrls: ['tab2.page.scss'],
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [
    CommonModule,
    FormsModule,
    IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonButton, 
    IonIcon, IonSearchbar, IonList, IonItem, IonLabel, 
    IonBadge, IonCard, IonCardContent, 
    IonSpinner, IonFab, IonFabButton
  ]
})
export class Tab2Page implements OnInit {
  // Datos de categorías
  categories: Category[] = [];
  filteredCategories: Category[] = [];
  
  // Estado de la página
  loading = false;
  searchText = '';

  constructor(
    private apiService: ApiService,
    private alertCtrl: AlertController,
    private loadingCtrl: LoadingController,
    private toastCtrl: ToastController,
    private modalCtrl: ModalController,
    private router: Router
  ) {
    addIcons({
      folderOutline, 
      folderOpenOutline, 
      createOutline, 
      trashOutline,
      addOutline, 
      refreshOutline, 
      searchOutline,
      cubeOutline
    });
  }

  ngOnInit() {
    // Solo cargar datos si el usuario está autenticado
    this.apiService.isAuthenticated().subscribe(isAuth => {
      if (isAuth) {
        this.loadCategories();
      }
    });
  }

  // Cargar la lista de categorías
  async loadCategories() {
    this.loading = true;
    
    // Reducimos la duración a 5000ms para que cierre automáticamente más rápido si hay problemas
    const loading = await this.loadingCtrl.create({
      message: 'Cargando categorías...',
      duration: 5000,
      spinner: 'circles'
    });
    await loading.present();

    this.apiService.getCategories().subscribe({
      next: (response) => {
        this.categories = response.data || [];
        
        // Obtener conteo de productos por categoría
        this.getProductCountForCategories();
        
        this.filterCategories(); // Aplicar filtros iniciales
        loading.dismiss();
        this.loading = false;
      },
      error: (error) => {
        console.error('Error al cargar categorías:', error);
        loading.dismiss();
        this.loading = false;
        this.showToast('Error al cargar categorías. Intente nuevamente.', 'danger');
      }
    });
  }
  
  // Obtener conteo de productos por categoría
  getProductCountForCategories() {
    this.apiService.getProducts().subscribe({
      next: (response) => {
        const products = response.data || [];
        
        // Crear un mapa con el conteo de productos por categoría
        const categoryCounts = new Map<number, number>();
        
        // Contar productos por categoría, teniendo en cuenta el stock
        products.forEach(product => {
          if (product.categoryId) {
            // Obtener el conteo actual
            const currentCount = categoryCounts.get(product.categoryId) || 0;
            
            // Sumar el stock del producto (para productos BULK)
            // o añadir 1 para productos UNIQUE
            const stockToAdd = product.stock || 1;
            
            // Actualizar el contador
            categoryCounts.set(product.categoryId, currentCount + stockToAdd);
          }
        });
        
        // Actualizar conteo en las categorías
        this.categories = this.categories.map(category => ({
          ...category,
          productCount: categoryCounts.get(category.id) || 0
        }));
        
        // Actualizar la vista filtrada
        this.filterCategories();
      },
      error: (error) => {
        console.error('Error al obtener conteo de productos:', error);
      }
    });
  }

  // Filtrar categorías según la búsqueda
  filterCategories() {
    // Si no hay texto de búsqueda, mostrar todas las categorías (usando spread para crear nueva referencia)
    if (!this.searchText || this.searchText.trim() === '') {
      this.filteredCategories = [...this.categories];
      return;
    }

    // Búsqueda optimizada: convertir a minúsculas una sola vez
    const search = this.searchText.toLowerCase().trim();
    
    // Filtrado más eficiente
    requestAnimationFrame(() => {
      this.filteredCategories = this.categories.filter(category => 
        category.name.toLowerCase().includes(search) || 
        (category.description && category.description.toLowerCase().includes(search))
      );
    });
  }

  // Limpiar la búsqueda
  clearSearch() {
    this.searchText = '';
    // Usar setTimeout para evitar posibles problemas de detección de cambios
    setTimeout(() => {
      this.filterCategories();
    }, 0);
  }

  // Mostrar modal para agregar una nueva categoría
  async showAddCategoryModal() {
    const alert = await this.alertCtrl.create({
      header: 'Nueva Categoría',
      inputs: [
        {
          name: 'name',
          type: 'text',
          placeholder: 'Nombre de la categoría',
          attributes: {
            required: true
          }
        },
        {
          name: 'description',
          type: 'textarea',
          placeholder: 'Descripción (opcional)'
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
            if (!data.name || data.name.trim() === '') {
              this.showToast('El nombre de la categoría es obligatorio', 'warning');
              return false;
            }
            this.createCategory(data);
            return true;
          }
        }
      ]
    });

    await alert.present();
  }

  // Crear una nueva categoría
  async createCategory(categoryData: { name: string; description?: string }) {
    const loading = await this.loadingCtrl.create({
      message: 'Creando categoría...',
      spinner: 'circles',
      backdropDismiss: false
    });
    await loading.present();

    const newCategory = {
      name: categoryData.name.trim(),
      description: categoryData.description || ''
    };

    this.apiService.createCategory(newCategory).subscribe({
      next: (response) => {
        loading.dismiss();
        this.showToast('Categoría creada correctamente', 'success');
        
        // Optimización: Si el backend devuelve la categoría creada, la agregamos directamente
        if (response.data) {
          this.categories.push(response.data);
          this.filterCategories();
        } else {
          // Si no, recargamos toda la lista
          this.loadCategories();
        }
      },
      error: (error) => {
        loading.dismiss();
        console.error('Error al crear categoría:', error);
        this.showToast('Error al crear la categoría: ' + (error.error?.message || 'Error en el servidor'), 'danger');
      }
    });
  }

  // Mostrar modal para editar categoría existente
  async editCategory(category: Category) {
    const alert = await this.alertCtrl.create({
      header: 'Editar Categoría',
      inputs: [
        {
          name: 'name',
          type: 'text',
          placeholder: 'Nombre de la categoría',
          value: category.name,
          attributes: {
            required: true
          }
        },
        {
          name: 'description',
          type: 'textarea',
          placeholder: 'Descripción (opcional)',
          value: category.description || ''
        }
      ],
      buttons: [
        {
          text: 'Cancelar',
          role: 'cancel'
        },
        {
          text: 'Actualizar',
          handler: (data) => {
            if (!data.name || data.name.trim() === '') {
              this.showToast('El nombre de la categoría es obligatorio', 'warning');
              return false;
            }
            this.updateCategory(category.id, data);
            return true;
          }
        }
      ]
    });

    await alert.present();
  }

  // Actualizar una categoría existente
  async updateCategory(categoryId: number, categoryData: { name: string; description?: string }) {
    const loading = await this.loadingCtrl.create({
      message: 'Actualizando categoría...',
      spinner: 'circles',
      backdropDismiss: false
    });
    await loading.present();

    // Preparar los datos para enviar al servidor
    const updatedData = {
      name: categoryData.name.trim(),
      description: categoryData.description || ''
    };

    this.apiService.updateCategory(categoryId, updatedData).subscribe({
      next: (response) => {
        loading.dismiss();
        this.showToast('Categoría actualizada correctamente', 'success');
        
        // Optimización: Actualizar directamente en la lista local en lugar de recargar todo
        if (response.data) {
          // Encontrar y actualizar la categoría en el arreglo local
          const index = this.categories.findIndex(cat => cat.id === categoryId);
          if (index !== -1) {
            this.categories[index] = {
              ...this.categories[index],
              ...updatedData
            };
            this.filterCategories(); // Refrescar la vista filtrada
          } else {
            this.loadCategories(); // Si no se encuentra, recargar todo
          }
        } else {
          this.loadCategories(); // Si la respuesta no incluye datos, recargar todo
        }
      },
      error: (error) => {
        loading.dismiss();
        console.error('Error al actualizar categoría:', error);
        this.showToast('Error al actualizar la categoría: ' + (error.error?.message || 'Error en el servidor'), 'danger');
      }
    });
  }

  // Confirmar eliminación de categoría
  async confirmDeleteCategory(category: Category) {
    let message = `¿Está seguro de eliminar la categoría "${category.name}"?`;
    
    // Advertencia adicional si la categoría tiene productos
    if (category.productCount && category.productCount > 0) {
      message += `\n\n⚠️ Esta categoría tiene ${category.productCount} producto(s) asociados. Al eliminarla, estos productos quedarán sin categoría.`;
    }
    
    const alert = await this.alertCtrl.create({
      header: 'Confirmar eliminación',
      message: message,
      buttons: [
        {
          text: 'Cancelar',
          role: 'cancel'
        },
        {
          text: 'Eliminar',
          role: 'destructive',
          handler: () => {
            this.deleteCategory(category.id);
          }
        }
      ]
    });

    await alert.present();
  }

  // Eliminar una categoría
  async deleteCategory(categoryId: number) {
    const loading = await this.loadingCtrl.create({
      message: 'Eliminando categoría...',
      spinner: 'circles',
      backdropDismiss: false
    });
    await loading.present();

    this.apiService.deleteCategory(categoryId).subscribe({
      next: (response) => {
        loading.dismiss();
        this.showToast('Categoría eliminada correctamente', 'success');
        
        // Optimización: Eliminar directamente de la lista local
        this.categories = this.categories.filter(cat => cat.id !== categoryId);
        this.filterCategories(); // Actualizar la vista filtrada
      },
      error: (error) => {
        loading.dismiss();
        console.error('Error al eliminar categoría:', error);
        this.showToast('Error al eliminar la categoría: ' + (error.error?.message || 'Error en el servidor'), 'danger');
      }
    });
  }

  // Mostrar mensajes tipo toast
  async showToast(message: string, color: 'success' | 'danger' | 'warning' = 'success') {
    const toast = await this.toastCtrl.create({
      message: message,
      duration: 3000,
      color: color,
      position: 'bottom'
    });
    await toast.present();
  }
  
  // Ver productos de una categoría
  viewCategoryProducts(category: Category) {
    // Si no hay productos, mostrar un mensaje
    if (!category.productCount || category.productCount === 0) {
      this.showToast('Esta categoría no tiene productos asociados', 'warning');
      return;
    }
    
    console.log('Redirigiendo a productos con categoría:', category.id, category.name);
    
    // Redirigir a la pestaña de productos con el filtro de categoría aplicado
    // Usamos localStorage para pasar la información de la categoría seleccionada
    localStorage.setItem('selected_category_id', category.id.toString());
    localStorage.setItem('selected_category_name', category.name);
    localStorage.setItem('category_selection_timestamp', Date.now().toString()); // Añadir timestamp para forzar la detección
    
    // Redirigir a la pestaña de productos
    this.router.navigateByUrl('/tabs/tab3');
    
    // Mostrar mensaje informativo con la cantidad total de productos
    this.showToast(`Mostrando ${category.productCount} productos de la categoría "${category.name}"`, 'success');
  }
  
  // Mostrar productos de una categoría
  async showCategoryProducts(category: Category) {
    const loading = await this.loadingCtrl.create({
      message: `Cargando productos de ${category.name}...`,
      duration: 5000
    });
    await loading.present();
    
    this.apiService.getProducts().subscribe({
      next: (response) => {
        loading.dismiss();
        
        // Filtrar productos por categoría
        const products = (response.data || []).filter(
          product => product.categoryId === category.id
        );
        
        if (products.length === 0) {
          this.showToast('No se encontraron productos en esta categoría', 'warning');
          return;
        }
        
        // Mostrar un alert con los productos de la categoría
        this.showProductsAlert(category.name, products);
      },
      error: (error) => {
        loading.dismiss();
        console.error('Error al cargar productos de la categoría:', error);
        this.showToast('Error al cargar productos de la categoría', 'danger');
      }
    });
  }
  
  // Mostrar alerta con los productos de una categoría
  async showProductsAlert(categoryName: string, products: Product[]) {
    const alert = await this.alertCtrl.create({
      header: `Productos de ${categoryName}`,
      message: `<div class="product-list">
        ${products.map(product => `
          <div class="product-item">
            <strong>${product.name}</strong>
            <div>Precio: $${product.price.toFixed(2)}</div>
            <div>Stock: ${product.stock} ${product.type === 'BULK' ? '(cantidad)' : '(unidad)'}</div>
            ${product.code ? `<div>Código: ${product.code}</div>` : ''}
          </div>
        `).join('')}
        <div class="product-summary">
          <strong>Total de productos: ${products.reduce((total, product) => total + (product.stock || 1), 0)}</strong>
          <div>Total de artículos: ${products.length}</div>
        </div>
      </div>`,
      cssClass: 'products-alert',
      buttons: ['Cerrar']
    });
    
    await alert.present();
  }

  // Método para mostrar el modal de agregar producto
  async showAddProductModal() {
    // Redirigimos directamente al modal de nueva categoría
    this.showAddCategoryModal();
  }

  // Crear un nuevo producto
  async createProduct(productData: any) {
    // Método eliminado ya que ahora solo trabajaremos con categorías en esta página
    this.showToast('Esta funcionalidad ha sido movida a la pestaña de Productos', 'warning');
  }
}
