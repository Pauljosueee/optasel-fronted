import { Component, OnInit, OnDestroy, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { CommonModule, DecimalPipe, NgClass } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonButton,
  IonIcon, IonCard, IonCardHeader, IonCardTitle, IonCardSubtitle,
  IonCardContent, IonBadge, IonGrid, IonRow, IonCol, IonInput,
  IonSelect, IonSelectOption, IonItem, IonLabel, IonSpinner,
  IonFab, IonFabButton, AlertController, LoadingController,
  ToastController, AlertInput, ModalController
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  addOutline, refreshOutline, searchOutline, createOutline, trashOutline,
  cartOutline, cubeOutline, pricetagOutline, imageOutline
} from 'ionicons/icons';
import { ApiService } from '../services/api';
import { LoggingService } from '../services/logging.service';

interface Product {
  id: number;
  name: string;
  description?: string;
  price: number;
  stock: number;
  categoryId?: number | null;
  imageUrl?: string;
  code?: string;
  type?: string; // Añadir campo type
}

interface Category {
  id: number;
  name: string;
}

@Component({
  selector: 'app-tab3',
  templateUrl: 'tab3.page.html',
  styleUrls: ['tab3.page.scss'],
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [
    CommonModule,
    FormsModule,
    DecimalPipe,
    NgClass,
    IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonButton,
    IonIcon, IonCard, IonCardHeader, IonCardTitle, IonCardSubtitle,
    IonCardContent, IonBadge, IonGrid, IonRow, IonCol, IonInput,
    IonSelect, IonSelectOption, IonItem, IonLabel, IonSpinner,
    IonFab, IonFabButton
  ]
})
export class Tab3Page implements OnInit, OnDestroy {
  // Datos
  products: Product[] = [];
  filteredProducts: Product[] = [];
  categories: Category[] = [];
  
  // Filtros
  searchText = '';
  selectedCategory: number | string = '';
  sortBy = 'name';
  
  // Para detectar cambios en el lifecycle
  private navigationSubscription: any;
  private lastCategoryTimestamp: string | null = null;
  
  // Estado
  loading = false;

  constructor(
    private apiService: ApiService,
    private loggingService: LoggingService,
    private alertCtrl: AlertController,
    private loadingCtrl: LoadingController,
    private toastCtrl: ToastController,
    private router: Router,
    private route: ActivatedRoute,
    private modalCtrl: ModalController
  ) {
    addIcons({
      addOutline, 
      refreshOutline, 
      searchOutline, 
      createOutline, 
      trashOutline,
      cartOutline, 
      cubeOutline, 
      pricetagOutline, 
      imageOutline
    });
  }
  
  // Método para verificar y cargar la categoría seleccionada
  loadSelectedCategory() {
    const selectedCategoryId = localStorage.getItem('selected_category_id');
    const selectedCategoryName = localStorage.getItem('selected_category_name');
    const timestamp = localStorage.getItem('category_selection_timestamp');
    
    console.log('Verificando categoría seleccionada:', selectedCategoryId, selectedCategoryName, timestamp);
    
    // Solo procesar si hay un ID de categoría y el timestamp es nuevo
    if (selectedCategoryId && timestamp && timestamp !== this.lastCategoryTimestamp) {
      console.log('Cargando productos para categoría:', selectedCategoryId);
      
      // Actualizar el último timestamp
      this.lastCategoryTimestamp = timestamp;
      
      // Convertir a número para asegurar que la comparación funcione correctamente
      this.selectedCategory = parseInt(selectedCategoryId);
      
      // Mostrar toast informativo
      this.showToast(`Mostrando productos de la categoría: ${selectedCategoryName}`, 'success');
      
      // Primero cargar categorías y luego productos con el filtro aplicado
      this.loadCategories().then(() => {
        this.loadProducts().then(() => {
          // Forzar aplicación de filtros
          this.applyFilters();
          console.log('Filtros aplicados, mostrando productos de categoría ID:', this.selectedCategory);
          
          // No eliminamos los valores de localStorage para poder detectar futuras selecciones
        });
      });
      
      return true;
    }
    
    return false;
  }

  ngOnInit() {
    // Verificar si hay parámetros para crear producto con código escaneado
    this.route.queryParams.subscribe(params => {
      if (params['createWithCode']) {
        // Abrir modal de creación con el código escaneado después de cargar datos
        setTimeout(() => {
          this.showAddProductModalWithCode(params['createWithCode']);
        }, 1000);
        
        // Limpiar los parámetros de la URL
        this.router.navigate([], {
          queryParams: {},
          replaceUrl: true
        });
      }
    });
    
    // Solo cargar datos si el usuario está autenticado
    this.apiService.isAuthenticated().subscribe(isAuth => {
      if (isAuth) {
        // Intentar cargar la categoría seleccionada
        if (!this.loadSelectedCategory()) {
          // Si no hay categoría seleccionada, carga normal
          this.loadCategories();
          this.loadProducts();
        }
      }
    });
    
    // Subscribirse a eventos de navegación
    this.navigationSubscription = this.router.events.subscribe(() => {
      // Intentar cargar la categoría seleccionada cada vez que la ruta cambie
      this.loadSelectedCategory();
    });
  }
  
  ngOnDestroy() {
    // Limpiar la suscripción al destruir el componente
    if (this.navigationSubscription) {
      this.navigationSubscription.unsubscribe();
    }
  }

  // Cargar las categorías para los filtros
  async loadCategories() {
    return new Promise<void>((resolve, reject) => {
      this.apiService.getCategories().subscribe({
        next: (response) => {
          this.categories = response.data || [];
          resolve();
        },
        error: (error) => {
          console.error('Error al cargar categorías:', error);
          resolve(); // Resolvemos de todas formas para no bloquear la carga
        }
      });
    });
  }

  // Cargar la lista de productos
  async loadProducts() {
    this.loading = true;
    
    const loading = await this.loadingCtrl.create({
      message: 'Cargando productos...',
      duration: 10000
    });
    await loading.present();

    return new Promise<void>((resolve, reject) => {
      this.apiService.getProducts().subscribe({
        next: (response) => {
          this.products = response.data || [];
          this.applyFilters(); // Aplicar filtros iniciales
          loading.dismiss();
          this.loading = false;
          resolve();
        },
        error: (error) => {
          console.error('Error al cargar productos:', error);
          loading.dismiss();
          this.loading = false;
          this.showToast('Error al cargar productos. Intente nuevamente.', 'danger');
          resolve(); // Resolvemos de todas formas para no bloquear el flujo
        }
      });
    });
  }

  // Aplicar filtros a la lista de productos
  applyFilters() {
    let result = [...this.products];
    
    // Filtro por texto de búsqueda
    if (this.searchText) {
      const search = this.searchText.toLowerCase();
      result = result.filter(product => 
        product.name.toLowerCase().includes(search) || 
        (product.description && product.description.toLowerCase().includes(search)) ||
        (product.code && product.code.toLowerCase().includes(search))
      );
    }
    
    // Filtro por categoría
    if (this.selectedCategory) {
      // Asegurarnos de que estamos comparando números con números
      const categoryId = typeof this.selectedCategory === 'string' 
        ? parseInt(this.selectedCategory) 
        : this.selectedCategory;
      
      console.log('Filtrando por categoría ID:', categoryId);
      // Asegurarse que ambos son números para la comparación
      result = result.filter(product => {
        const productCategoryId = typeof product.categoryId === 'string' 
          ? parseInt(product.categoryId) 
          : product.categoryId;
        return productCategoryId === categoryId;
      });
    }
    
    // Ordenamiento
    switch (this.sortBy) {
      case 'name':
        result.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case 'price':
        result.sort((a, b) => a.price - b.price);
        break;
      case 'stock':
        result.sort((a, b) => b.stock - a.stock);
        break;
      case 'newest':
        // Asumiendo que los IDs más altos son los más recientes
        result.sort((a, b) => b.id - a.id);
        break;
    }
    
    this.filteredProducts = result;
    console.log('Productos filtrados:', this.filteredProducts.length);
  }

  // Limpiar todos los filtros
  clearFilters() {
    this.searchText = '';
    this.selectedCategory = ''; // Usar string vacío para el valor de "todas las categorías"
    this.sortBy = 'name';
    this.applyFilters();
    console.log('Filtros limpiados');
  }

  // Obtener el nombre de una categoría por su ID
  getCategoryName(categoryId?: number | null): string {
    if (!categoryId) return 'Sin categoría';
    
    const category = this.categories.find(c => c.id === categoryId);
    return category ? category.name : 'Sin categoría';
  }

  // Mostrar modal para agregar un nuevo producto
  async showAddProductModal() {
    // Usar el ProductModalComponent con las restricciones implementadas
    const { ProductModalComponent } = await import('../tab1/product-modal/product-modal.component');
    
    const modal = await this.modalCtrl.create({
      component: ProductModalComponent,
      componentProps: {
        categories: this.categories,
        onProductCreated: (productData: any) => {
          console.log('=== CALLBACK RECIBIDO EN TAB3 ===');
          console.log('Datos del producto:', productData);
          this.createProduct(productData);
        }
      }
    });

    await modal.present();

    console.log('=== ESPERANDO QUE EL MODAL SE CIERRE (TAB3) ===');
    
    const { data, role } = await modal.onDidDismiss();
    
    console.log('=== MODAL DISMISSED (TAB3) ===');
    console.log('Modal role:', role);
    console.log('Modal data:', data);

    // DESHABILITADO: El callback ya maneja la creación del producto
    // No llamar createProduct aquí para evitar duplicación
    
    /* 
    if (role === 'confirm' && data) {
      console.log('Llamando createProduct desde onDidDismiss:', data);
      this.createProduct(data);
    } else {
      console.log('Modal cancelado o sin datos');
    }
    */
    
    console.log('onDidDismiss: No se ejecuta createProduct aquí, el callback ya lo manejó');
  }

  // Método para abrir modal de producto con código escaneado prellenado
  async showAddProductModalWithCode(scannedCode: string) {
    console.log('=== ABRIENDO MODAL CON CÓDIGO ESCANEADO ===');
    console.log('Código escaneado:', scannedCode);
    
    const { ProductModalComponent } = await import('../tab1/product-modal/product-modal.component');
    
    const modal = await this.modalCtrl.create({
      component: ProductModalComponent,
      componentProps: {
        categories: this.categories,
        scannedBarcode: scannedCode, // Prellenar con el código escaneado
        onProductCreated: (productData: any) => {
          console.log('=== CALLBACK RECIBIDO EN TAB3 CON CÓDIGO ESCANEADO ===');
          console.log('Datos del producto:', productData);
          this.createProduct(productData);
        }
      }
    });

    await modal.present();

    console.log('=== ESPERANDO QUE EL MODAL SE CIERRE (TAB3 CON CÓDIGO) ===');
    
    const { data, role } = await modal.onDidDismiss();
    
    console.log('=== MODAL DISMISSED (TAB3 CON CÓDIGO) ===');
    console.log('Modal role:', role);
    console.log('Modal data:', data);

    // DESHABILITADO: El callback ya maneja la creación del producto
    // No llamar createProduct aquí para evitar duplicación
    
    /* 
    if (role === 'confirm' && data) {
      console.log('Llamando createProduct desde onDidDismiss con código:', data);
      this.createProduct(data);
    } else {
      console.log('Modal cancelado o sin datos');
    }
    */
    
    console.log('onDidDismiss con código: No se ejecuta createProduct aquí, el callback ya lo manejó');
  }

  // Segundo paso: seleccionar tipo de producto
  async selectTypeForProduct(productData: any) {
    const alert = await this.alertCtrl.create({
      header: 'Tipo de Producto',
      inputs: [
        {
          type: 'radio',
          label: 'Unidad',
          value: 'UNIQUE',
          checked: true
        },
        {
          type: 'radio',
          label: 'Cantidad',
          value: 'BULK',
          checked: false
        }
      ],
      buttons: [
        {
          text: 'Atrás',
          role: 'cancel',
          handler: () => {
            // Volver al paso anterior
            this.showAddProductModal();
          }
        },
        {
          text: 'Siguiente',
          handler: (type) => {
            // Validar que si es UNIQUE tenga código
            if (type === 'UNIQUE' && (!productData.code || productData.code.trim() === '')) {
              this.showToast('El código es obligatorio para productos por unidad', 'warning');
              // Volver al paso anterior para corregir
              setTimeout(() => this.showAddProductModal(), 1000);
              return false;
            }

            // Guardar el tipo y continuar con la selección de categoría
            this.selectCategoryForProduct({...productData, type});
            return true;
          }
        }
      ]
    });

    await alert.present();
  }

  // Tercer paso: seleccionar categoría para el producto
  async selectCategoryForProduct(productData: any) {
    // Asegurarse de que tenemos las categorías más actualizadas
    await this.loadCategories();
    
    const inputs: AlertInput[] = this.categories.map(category => ({
      type: 'radio',
      label: category.name,
      value: category.id.toString(), // Convertir a string para evitar problemas de tipo
      checked: false
    }));
    
    // Agregar opción "Sin categoría"
    inputs.unshift({
      type: 'radio',
      label: 'Sin categoría',
      value: 'null', // Usar string 'null' en lugar de null
      checked: true
    });
    
    const alert = await this.alertCtrl.create({
      header: 'Seleccionar Categoría',
      inputs: inputs,
      buttons: [
        {
          text: 'Atrás',
          role: 'cancel',
          handler: () => {
            // Volver al paso anterior
            this.selectTypeForProduct(productData);
          }
        },
        {
          text: 'Guardar Producto',
          handler: (categoryId) => {
            // Completar datos del producto y guardar
            const completeProductData = {
              ...productData,
              categoryId: categoryId === 'null' ? null : parseInt(categoryId), // Convertir de vuelta a número o null
              price: parseFloat(productData.price),
              stock: parseInt(productData.stock)
            };
            
            this.createProduct(completeProductData);
            return true;
          }
        }
      ]
    });

    await alert.present();
  }
  
  // Crear un nuevo producto
  async createProduct(productData: any) {
    console.log('=== CREANDO PRODUCTO EN TAB3 ===');
    console.log('Datos recibidos:', productData);
    
    const loading = await this.loadingCtrl.create({
      message: 'Creando producto...'
    });
    await loading.present();

    try {
      // Determinar tipo de producto basado en el stock
      const stock = parseInt(productData.stock);
      productData.type = stock === 1 ? 'UNIQUE' : 'BULK';
      
      // Asegurarse de que los campos obligatorios estén presentes
      if (productData.type === 'UNIQUE' && (!productData.code || productData.code.trim() === '')) {
        loading.dismiss();
        this.showToast('El código es obligatorio para productos únicos (stock = 1)', 'warning');
        return;
      }

      // Generar código automático para productos BULK si no se proporciona
      if (productData.type === 'BULK' && (!productData.code || productData.code.trim() === '')) {
        productData.code = 'BULK-' + Date.now().toString().substring(6);
      }

      // Asegurarse de que los campos numéricos son números
      productData.price = typeof productData.price === 'string' ? 
        parseFloat(productData.price) : productData.price;
      
      productData.stock = typeof productData.stock === 'string' ? 
        parseInt(productData.stock, 10) : productData.stock;
        
      // Eliminar el campo imageUrl si existe
      if ('imageUrl' in productData) {
        delete productData.imageUrl;
      }

      // Verificar campos obligatorios antes de enviar
      console.log('Datos del producto a enviar:', productData);

      this.apiService.createProduct(productData).subscribe({
        next: (response) => {
          loading.dismiss();
          
          // Registrar la creación del producto en los logs
          const createdProduct = response.data || productData;
          this.loggingService.logProductCreated(createdProduct);
          
          this.showToast('Producto creado correctamente', 'success');
          this.loadProducts(); // Recargar la lista
        },
        error: (error) => {
          loading.dismiss();
          console.error('Error al crear producto:', error);
          console.log('Detalles del error:', error.error);
          console.log('Status del error:', error.status);
          
          // Si el producto se creó exitosamente (status 201) o response indica éxito
          if (error.status === 201 || error.status === 200 || (error.error && error.error.success)) {
            console.log('Producto creado exitosamente a pesar del error de comunicación');
            this.showToast('Producto creado correctamente', 'success');
            this.loadProducts();
          } else if (error.status === 409) {
            // Error 409 puede significar que ya existe o que se creó exitosamente
            // Verificar si el producto se creó recargando la lista
            console.log('Error 409 detectado - verificando si el producto se creó');
            this.loadProducts();
            
            // Dar un momento para que se carguen los productos y luego verificar
            setTimeout(() => {
              const productExists = this.products.some(p => p.code === error.error?.data?.code || p.name === error.error?.data?.name);
              if (productExists) {
                this.showToast('Producto creado correctamente', 'success');
              } else {
                this.showToast('Error: Ya existe un producto con ese código', 'warning');
              }
            }, 1000);
          } else {
            // Solo mostrar error si realmente falló
            console.log('Error real al crear producto');
            this.showToast('Error al crear el producto: ' + (error.error?.message || 'Error en el servidor'), 'danger');
          }
        }
      });
    } catch (error) {
      loading.dismiss();
      console.error('Error inesperado al crear producto:', error);
      this.showToast('Error inesperado al crear el producto', 'danger');
    }
  }

  // Mostrar modal para editar producto existente con carga previa
  async editProductWithFetch(productId: number) {
    try {
      // Mostrar indicador de carga
      const loading = await this.loadingCtrl.create({
        message: 'Cargando producto...',
        backdropDismiss: false,
        duration: 10000 // 10 segundos como máximo
      });
      await loading.present();
      
      console.log(`Obteniendo datos actualizados del producto ID: ${productId}`);
      
      // Obtener datos actualizados del producto desde el backend
      this.apiService.getProduct(productId).subscribe({
        next: (response) => {
          loading.dismiss();
          const product = response.data;
          
          if (!product) {
            this.showToast('No se pudo encontrar el producto', 'danger');
            return;
          }
          
          console.log('Datos obtenidos del producto:', product);
          
          // Mostrar formulario de edición con los datos actualizados
          this.editProduct(product);
        },
        error: (error) => {
          loading.dismiss();
          console.error('Error al cargar el producto:', error);
          
          let errorMessage = 'Error al cargar los datos del producto';
          if (error.status === 0) {
            errorMessage = 'Error de conexión con el servidor';
          } else if (error.status === 404) {
            errorMessage = 'Producto no encontrado';
          } else if (error.error?.message) {
            errorMessage = error.error.message;
          }
          
          this.showToast(errorMessage, 'danger');
          
          // Como alternativa, buscar el producto en la lista local
          const localProduct = this.products.find(p => p.id === productId);
          if (localProduct) {
            console.log('Usando datos locales del producto como alternativa:', localProduct);
            this.editProduct(localProduct);
          } else {
            console.error('No se encontró el producto ni en el servidor ni localmente');
          }
        }
      });
    } catch (error) {
      console.error('Error al iniciar edición de producto:', error);
      this.showToast('Error al preparar el formulario de edición', 'danger');
    }
  }
  
  // Mostrar modal para editar producto existente
  async editProduct(product: Product) {
    const { ProductModalComponent } = await import('../tab1/product-modal/product-modal.component');
    
    const modal = await this.modalCtrl.create({
      component: ProductModalComponent,
      componentProps: {
        product: { ...product }, // Enviar una copia para evitar mutaciones
        categories: this.categories,
        isEditing: true,
        onProductCreated: (productData: any) => {
          console.log('=== CALLBACK RECIBIDO EN TAB3 (EDICIÓN) ===');
          console.log('Datos del producto editado:', productData);
          this.updateProduct(product.id, productData);
        }
      },
    });

    await modal.present();

    console.log('=== ESPERANDO QUE EL MODAL SE CIERRE (TAB3 EDICIÓN) ===');
    
    const { data, role } = await modal.onDidDismiss();
    
    console.log('=== MODAL DISMISSED (TAB3 EDICIÓN) ===');
    console.log('Modal role:', role);
    console.log('Modal data:', data);

    // DESHABILITADO: El callback ya maneja la actualización del producto
    // No llamar updateProduct aquí para evitar duplicación
    
    /* 
    if (role === 'confirm' && data) {
      console.log('Llamando updateProduct desde onDidDismiss:', data);
      this.updateProduct(product.id, data);
    } else {
      console.log('Modal cancelado o sin datos');
    }
    */
    
    console.log('onDidDismiss edición: No se ejecuta updateProduct aquí, el callback ya lo manejó');
  }
  
  // Actualizar un producto existente
  async updateProduct(productId: number, productData: any) {
    const loading = await this.loadingCtrl.create({
      message: 'Actualizando producto...',
      backdropDismiss: false
    });
    await loading.present();

    try {
      console.log(`Iniciando actualización del producto ID: ${productId}`);
      console.log('Datos a enviar:', productData);
      
      // Determinar tipo de producto basado en el stock
      const stock = parseInt(productData.stock);
      productData.type = stock === 1 ? 'UNIQUE' : 'BULK';
      
      // Validar el código según el tipo de producto
      if (productData.type === 'UNIQUE' && (!productData.code || productData.code.trim() === '')) {
        loading.dismiss();
        this.showToast('El código es obligatorio para productos únicos (stock = 1)', 'warning');
        return;
      }

      // Para productos BULK, el código es opcional
      // Si el código está presente pero vacío para un producto BULK, lo eliminamos
      if (productData.type === 'BULK' && productData.code !== undefined && productData.code.trim() === '') {
        delete productData.code;
        console.log('Eliminando campo code vacío para que se mantenga el existente');
      }

      // Asegurarse de que los campos numéricos son números
      if (typeof productData.price === 'string') {
        productData.price = parseFloat(productData.price);
      }
      
      if (typeof productData.stock === 'string') {
        productData.stock = parseInt(productData.stock, 10);
      }
      
      if (productData.categoryId && typeof productData.categoryId === 'string') {
        productData.categoryId = parseInt(productData.categoryId, 10);
      }
        
      // Eliminar el campo imageUrl si existe
      if ('imageUrl' in productData) {
        delete productData.imageUrl;
      }
      
      // Eliminar el ID si está presente (debe ir en la URL, no en el cuerpo)
      if ('id' in productData) {
        delete productData.id;
      }

      // Verificar campos obligatorios antes de enviar
      console.log('Datos finales del producto a actualizar:', productData);

      // Realizar la actualización en el backend
      this.apiService.updateProduct(productId, productData).subscribe({
        next: (response) => {
          loading.dismiss();
          console.log('Respuesta exitosa:', response);
          
          // Registrar la actualización del producto en los logs
          const originalProduct = this.products.find(p => p.id === productId);
          if (originalProduct) {
            const updatedProduct = response.data || { ...originalProduct, ...productData };
            this.loggingService.logProductUpdated(originalProduct, updatedProduct);
          }
          
          this.showToast('Producto actualizado correctamente', 'success');
          // Recargar los productos después de un breve retraso para dar tiempo al backend
          setTimeout(() => this.loadProducts(), 300);
        },
        error: (error) => {
          loading.dismiss();
          console.error('Error al actualizar producto:', error);
          
          // Intentar obtener un mensaje de error más específico
          let errorMessage = 'Error al actualizar el producto';
          
          if (error.userMessage) {
            // Usar el mensaje personalizado si existe
            errorMessage = error.userMessage;
          } else if (error.error?.message) {
            // Usar el mensaje del servidor si existe
            errorMessage = error.error.message;
          } else if (error.status === 0) {
            errorMessage = 'Error de conexión con el servidor';
          } else if (error.status === 404) {
            errorMessage = 'Producto no encontrado';
          } else if (error.status === 400) {
            errorMessage = 'Datos incorrectos';
          } else if (error.status === 401 || error.status === 403) {
            errorMessage = 'No tiene permisos para actualizar este producto';
          }
          
          this.showToast(errorMessage, 'danger');
        }
      });
    } catch (error) {
      loading.dismiss();
      console.error('Error inesperado en el proceso de actualización:', error);
      this.showToast('Error inesperado al actualizar el producto', 'danger');
    }
  }

  // Abrir modal de retiro de producto
  async openRemoveProductModal(product: Product) {
    console.log('=== ABRIENDO MODAL DE RETIRO ===');
    console.log('Producto seleccionado:', product);
    
    try {
      console.log('Importando componente modal...');
      const { RemoveProductModalComponent } = await import('./remove-product-modal/remove-product-modal.component');
      console.log('Componente importado exitosamente');
      
      console.log('Creando modal...');
      const modal = await this.modalCtrl.create({
        component: RemoveProductModalComponent,
        componentProps: {
          product: product,
          onClose: (data?: any, role?: string) => {
            console.log('Modal cerrado con role:', role, 'data:', data);
            modal.dismiss(data, role);
          }
        },
        backdropDismiss: false,
        showBackdrop: true,
        animated: true
      });
      console.log('Modal creado exitosamente');

      console.log('Presentando modal...');
      await modal.present();
      console.log('Modal presentado exitosamente');

      const { data, role } = await modal.onWillDismiss();
      console.log('Modal cerrado definitivamente con role:', role, 'data:', data);

      if (role === 'confirm' && data) {
        await this.processProductRemoval(data);
      }
    } catch (error) {
      console.error('=== ERROR AL ABRIR MODAL ===');
      console.error('Error completo:', error);
      this.showToast('Error al abrir el modal de retiro', 'danger');
    }
  }

  // Procesar el retiro del producto (completo o parcial)
  async processProductRemoval(removalData: any) {
    // Obtener el producto antes del retiro para el logging
    const product = this.products.find(p => p.id === removalData.productId);
    
    const loading = await this.loadingCtrl.create({
      message: removalData.willDeleteCompletely ? 'Eliminando producto...' : 'Retirando stock...'
    });
    await loading.present();

    if (removalData.willDeleteCompletely) {
      // Eliminar completamente el producto
      this.apiService.deleteProduct(removalData.productId).subscribe({
        next: (response) => {
          loading.dismiss();
          
          // Registrar la eliminación completa en los logs con la razón
          if (product) {
            this.loggingService.logProductDeleted(product, removalData.reason, removalData.notes);
          }
          
          this.showToast('Producto eliminado correctamente', 'success');
          this.loadProducts(); // Recargar la lista
        },
        error: (error) => {
          loading.dismiss();
          console.error('Error al eliminar producto:', error);
          this.showToast('Error al eliminar el producto: ' + (error.error?.message || 'Error en el servidor'), 'danger');
        }
      });
    } else {
      // Retirar cantidad parcial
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
}
