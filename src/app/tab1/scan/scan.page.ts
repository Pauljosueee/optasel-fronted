import { Component, OnInit, ViewChild, ElementRef, AfterViewInit } from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
import { 
  IonHeader, 
  IonToolbar, 
  IonTitle, 
  IonContent, 
  IonButton, 
  IonIcon, 
  IonItem, 
  IonLabel,
  IonCard, 
  IonCardContent, 
  IonSpinner,
  IonFab,
  IonFabButton,
  IonBackButton,
  IonButtons,
  IonSegment,
  IonSegmentButton,
  IonInput,
  IonSelect,
  IonSelectOption,
  IonTextarea,
  ToastController,
  AlertController
} from '@ionic/angular/standalone';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { BarcodeService } from '../../services/barcode.service';
import { ApiService } from '../../services/api';
import { addIcons } from 'ionicons';
import { 
  barcodeOutline, 
  scanOutline, 
  flashlightOutline, 
  closeCircleOutline,
  arrowBackOutline,
  addOutline,
  searchOutline,
  cameraOutline,
  checkmarkCircle,
  timeOutline,
  addCircleOutline,
  removeCircleOutline,
  eyeOutline
} from 'ionicons/icons';

@Component({
  selector: 'app-scan',
  templateUrl: './scan.page.html',
  styleUrls: ['./scan.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonButton,
    IonIcon,
    IonItem,
    IonLabel,
    IonCard,
    IonCardContent,
    IonSpinner,
    IonFab,
    IonFabButton,
    IonBackButton,
    IonButtons,
    IonSegment,
    IonSegmentButton,
    IonInput,
    IonSelect,
    IonSelectOption,
    IonTextarea
  ]
})
export class ScanPage implements OnInit, AfterViewInit {
  @ViewChild('hidScannerInput', { static: false }) hidScannerInput!: ElementRef<HTMLInputElement>;

  // Existing properties
  isScanning = false;
  isLoading = false;
  lastScannedCode: string | null = null;
  scannedProduct: any = null;
  error: string | null = null;

  // New HID scanner properties
  scannerMode: 'camera' | 'hid' = 'hid'; // Default to HID scanner
  hidScannerReady = false;
  hidInputBuffer = '';
  hidScannerTimeout: any = null;

  // Movement registration properties
  movementType: 'entry' | 'exit' = 'entry';
  movementQuantity: number = 1;
  movementReason: string = '';
  movementNotes: string = '';
  movementRegistered = false;
  updatedStock: number = 0;

  constructor(
    private barcodeService: BarcodeService,
    private apiService: ApiService,
    private router: Router,
    private route: ActivatedRoute,
    private toastCtrl: ToastController,
    private alertCtrl: AlertController
  ) {
    addIcons({
      barcodeOutline,
      scanOutline,
      flashlightOutline,
      closeCircleOutline,
      arrowBackOutline,
      addOutline,
      searchOutline,
      cameraOutline,
      checkmarkCircle,
      timeOutline,
      addCircleOutline,
      removeCircleOutline,
      eyeOutline
    });
  }

  ngOnInit() {
    // Comprobar si venimos con un parámetro para escanear directamente
    this.route.queryParams.subscribe(params => {
      if (params['action'] === 'scan') {
        setTimeout(() => this.startScan(), 1000);
      }
    });
  }

  ngAfterViewInit() {
    // Initialize HID scanner after view is ready
    if (this.scannerMode === 'hid') {
      this.initializeHidScanner();
    }
  }

  initializeHidScanner() {
    setTimeout(() => {
      this.hidScannerReady = true;
      this.focusHidInput();
    }, 1000);
  }

  focusHidInput() {
    if (this.hidScannerInput && this.scannerMode === 'hid') {
      try {
        this.hidScannerInput.nativeElement.focus();
      } catch (error) {
        console.log('Unable to focus HID input:', error);
      }
    }
  }

  onScannerModeChange() {
    this.error = null;
    this.scannedProduct = null;
    this.lastScannedCode = null;
    
    if (this.scannerMode === 'hid') {
      this.initializeHidScanner();
    } else {
      this.hidScannerReady = false;
    }
  }

  onHidScannerKeyDown(event: KeyboardEvent) {
    // Only process if in HID mode
    if (this.scannerMode !== 'hid' || this.isLoading) {
      return;
    }

    // Clear timeout if it exists
    if (this.hidScannerTimeout) {
      clearTimeout(this.hidScannerTimeout);
    }

    // If Enter key is pressed, process the barcode
    if (event.key === 'Enter') {
      event.preventDefault();
      const barcode = this.hidInputBuffer.trim();
      
      if (barcode) {
        this.lastScannedCode = barcode;
        this.searchProduct(barcode);
        this.hidInputBuffer = '';
        this.hidScannerInput.nativeElement.value = '';
      }
      return;
    }

    // For other keys, add to buffer
    if (event.key.length === 1) {
      this.hidInputBuffer += event.key;
      this.hidScannerInput.nativeElement.value = this.hidInputBuffer;
      
      // Set timeout to clear buffer if no Enter received (incomplete scan)
      this.hidScannerTimeout = setTimeout(() => {
        this.hidInputBuffer = '';
        this.hidScannerInput.nativeElement.value = '';
      }, 2000);
    }

    // Handle special keys
    if (event.key === 'Backspace') {
      this.hidInputBuffer = this.hidInputBuffer.slice(0, -1);
      this.hidScannerInput.nativeElement.value = this.hidInputBuffer;
    }
  }

  async startScan() {
    // Only use camera scanning if in camera mode
    if (this.scannerMode !== 'camera') {
      return;
    }

    this.isScanning = true;
    this.error = null;
    
    try {
      console.log('Iniciando el escáner de códigos de barras con cámara...');
      const barcode = await this.barcodeService.scan();
      console.log('Resultado del escaneo:', barcode);
      
      if (barcode) {
        this.lastScannedCode = barcode;
        this.searchProduct(barcode);
      } else {
        this.isScanning = false;
        console.log('No se pudo escanear el código de barras');
        
        const toast = await this.toastCtrl.create({
          message: 'No se pudo escanear el código de barras o se canceló la operación',
          duration: 2000,
          position: 'bottom',
          color: 'warning'
        });
        await toast.present();
      }
    } catch (error) {
      this.isScanning = false;
      console.error('Error al iniciar el escáner:', error);
      this.error = 'Error al iniciar el escáner: ' + (error instanceof Error ? error.message : String(error));
      
      const toast = await this.toastCtrl.create({
        message: 'Error al iniciar el escáner de códigos. Verifique los permisos de cámara.',
        duration: 3000,
        position: 'bottom',
        color: 'danger'
      });
      await toast.present();
    }
  }

  stopScan() {
    this.barcodeService.stopScan();
    this.isScanning = false;
  }

  searchProduct(code: string) {
    this.isLoading = true;
    this.scannedProduct = null;
    this.error = null;
    
    // Usar el método que busca por cualquier código (interno o barcode)
    this.apiService.scanProductByAnyCode(code).subscribe({
      next: (response) => {
        this.isLoading = false;
        
        if (response.success && response.data) {
          this.scannedProduct = response.data;
          this.showProductFound();
        } else {
          this.error = 'Producto no encontrado';
          this.showProductNotFound(code);
        }
      },
      error: (error) => {
        this.isLoading = false;
        this.error = 'Error al buscar el producto';
        console.error('Error al buscar producto:', error);
        this.showProductNotFound(code);
      }
    });
  }

  async showProductFound() {
    const toast = await this.toastCtrl.create({
      message: `Producto encontrado: ${this.scannedProduct.name}`,
      duration: 2000,
      position: 'bottom',
      color: 'success'
    });
    await toast.present();
  }

  async showProductNotFound(code: string) {
    const alert = await this.alertCtrl.create({
      header: 'Producto no encontrado',
      message: `No se encontró ningún producto con el código ${code}. ¿Desea crear un nuevo producto con este código de barras?`,
      buttons: [
        {
          text: 'Cancelar',
          role: 'cancel'
        },
        {
          text: 'Crear Producto',
          handler: () => {
            // En lugar de navegar, ir al Tab3 (productos) y abrir el modal con el código
            this.router.navigate(['/tabs/tab3'], {
              queryParams: { createWithCode: code }
            });
          }
        }
      ]
    });
    
    await alert.present();
  }

  viewProductDetails() {
    if (this.scannedProduct && this.scannedProduct.id) {
      this.router.navigate(['/tabs/tab1/detail', this.scannedProduct.id]);
    }
  }

  scanAgain() {
    this.lastScannedCode = null;
    this.scannedProduct = null;
    this.error = null;
    this.resetMovementForm();
    
    if (this.scannerMode === 'camera') {
      this.startScan();
    } else {
      // For HID scanner, just refocus the input
      setTimeout(() => this.focusHidInput(), 100);
    }
  }

  resetMovementForm() {
    this.movementType = 'entry';
    this.movementQuantity = 1;
    this.movementReason = '';
    this.movementNotes = '';
    this.movementRegistered = false;
    this.updatedStock = 0;
  }

  isMovementFormValid(): boolean {
    return !!(
      this.movementQuantity && 
      this.movementQuantity > 0 && 
      this.movementReason &&
      (this.movementType === 'entry' || this.movementQuantity <= this.scannedProduct?.stock)
    );
  }

  async registerMovement() {
    if (!this.isMovementFormValid() || !this.scannedProduct) {
      const toast = await this.toastCtrl.create({
        message: 'Por favor complete todos los campos requeridos',
        duration: 2000,
        color: 'warning'
      });
      await toast.present();
      return;
    }

    this.isLoading = true;

    try {
      const movementData = {
        productId: this.scannedProduct.id,
        type: this.movementType,
        quantity: this.movementQuantity,
        reason: this.movementReason,
        notes: this.movementNotes || undefined,
        scannedCode: this.lastScannedCode
      };

      console.log('Registrando movimiento:', movementData);

      // Call the API to register the movement
      const response = await this.apiService.registerMovement(movementData).toPromise();

      if (response?.success) {
        this.movementRegistered = true;
        
        // Update the displayed stock
        if (this.movementType === 'entry') {
          this.updatedStock = this.scannedProduct.stock + this.movementQuantity;
        } else {
          this.updatedStock = this.scannedProduct.stock - this.movementQuantity;
        }

        // Update the product stock in memory
        this.scannedProduct.stock = this.updatedStock;

        const toast = await this.toastCtrl.create({
          message: `Movimiento de ${this.movementType === 'entry' ? 'entrada' : 'salida'} registrado correctamente`,
          duration: 3000,
          color: 'success'
        });
        await toast.present();

        // Refocus HID input for next scan
        if (this.scannerMode === 'hid') {
          setTimeout(() => this.focusHidInput(), 1000);
        }
      } else {
        throw new Error(response?.message || 'Error al registrar movimiento');
      }
    } catch (error) {
      console.error('Error al registrar movimiento:', error);
      
      const toast = await this.toastCtrl.create({
        message: 'Error al registrar el movimiento. Inténtelo de nuevo.',
        duration: 3000,
        color: 'danger'
      });
      await toast.present();
    } finally {
      this.isLoading = false;
    }
  }

  goBack() {
    this.router.navigate(['/tabs/tab1']);
  }

  ionViewWillLeave() {
    // Asegurarse de detener el escáner cuando se salga de la página
    if (this.isScanning) {
      this.stopScan();
    }
    
    // Clear HID scanner timeout
    if (this.hidScannerTimeout) {
      clearTimeout(this.hidScannerTimeout);
    }
  }

  ionViewDidEnter() {
    // Re-focus HID input when returning to page
    if (this.scannerMode === 'hid') {
      setTimeout(() => this.focusHidInput(), 500);
    }
  }
}
