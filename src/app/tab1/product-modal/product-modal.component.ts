import { Component, OnInit, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { 
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonItem,
  IonLabel,
  IonInput,
  IonTextarea,
  IonSelect,
  IonSelectOption,
  IonButton,
  IonButtons,
  IonIcon,
  ModalController, 
  ToastController
} from '@ionic/angular/standalone';
import { ApiService } from '../../services/api';

@Component({
  selector: 'app-product-modal',
  templateUrl: './product-modal.component.html',
  styleUrls: ['./product-modal.component.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonItem,
    IonLabel,
    IonInput,
    IonTextarea,
    IonSelect,
    IonSelectOption,
    IonButton,
    IonButtons,
    IonIcon
  ]
})
export class ProductModalComponent implements OnInit {
  @Input() product: any;
  @Input() scannedBarcode: string = '';
  @Input() onProductCreated?: (productData: any) => void;

  productForm: FormGroup;
  categories: any[] = [];
  isEditing = false;

  constructor(
    private fb: FormBuilder,
    private modalCtrl: ModalController,
    private toastCtrl: ToastController,
    private apiService: ApiService
  ) {
    this.productForm = this.fb.group({
      name: ['', [Validators.required]],
      description: [''],
      price: [0, [Validators.required, Validators.min(0)]],
      stock: [1, [Validators.required, Validators.min(0)]],
      code: [''],
      type: ['UNIQUE', [Validators.required]],
      categoryId: ['']
    });
  }
  
  ngOnInit() {
    this.loadCategories();
    this.isEditing = !!this.product;
    
    if (this.product) {
      this.productForm.patchValue(this.product);
    }
    
    if (this.scannedBarcode) {
      // Si viene un código escaneado, ponerlo en el campo code y configurar como UNIQUE
      console.log('=== MODAL RECIBIÓ CÓDIGO ESCANEADO ===');
      console.log('Código:', this.scannedBarcode);
      console.log('Solo prellenando campos, NO creando automáticamente');
      
      this.productForm.patchValue({
        code: this.scannedBarcode,
        type: 'UNIQUE',
        stock: 1
      });
    }

    this.productForm.get('type')?.valueChanges.subscribe(type => {
      this.adjustFormForProductType(type);
    });

    this.adjustFormForProductType(this.productForm.get('type')?.value || 'UNIQUE');
  }

  // Prevenir que el escáner dispare automáticamente el submit
  onCodeKeyDown(event: KeyboardEvent) {
    console.log('=== TECLA PRESIONADA EN CAMPO CÓDIGO ===');
    console.log('Tecla:', event.key);
    
    // Si es Enter, prevenir el submit automático
    if (event.key === 'Enter') {
      console.log('Enter detectado en campo código - PREVENIDO submit automático');
      event.preventDefault();
      event.stopPropagation();
      
      // Solo mostrar mensaje informativo
      this.toastCtrl.create({
        message: 'Código escaneado. Complete los demás campos y presione "Crear Producto"',
        duration: 3000,
        color: 'primary',
        position: 'top'
      }).then(toast => toast.present());
    }
  }

  adjustFormForProductType(type: string) {
    const codeControl = this.productForm.get('code');
    const stockControl = this.productForm.get('stock');

    if (type === 'UNIQUE') {
      // Para UNIQUE: código obligatorio, stock fijo en 1
      codeControl?.setValidators([Validators.required]);
      stockControl?.setValue(1);
      stockControl?.setValidators([Validators.required, Validators.min(0), Validators.max(1)]);
    } else {
      // Para BULK: código no requerido (se genera automáticamente), stock sin límite
      codeControl?.setValidators([]);
      codeControl?.setValue(''); // Limpiar el código para BULK
      if (stockControl?.value <= 1) {
        stockControl?.setValue(10);
      }
      stockControl?.setValidators([Validators.required, Validators.min(0)]);
    }

    codeControl?.updateValueAndValidity();
    stockControl?.updateValueAndValidity();
  }

  loadCategories() {
    this.apiService.getCategories().subscribe({
      next: (response) => {
        if (response.success) {
          this.categories = response.data;
        }
      },
      error: (error) => {
        console.error('Error loading categories:', error);
      }
    });
  }

  dismiss(data: any = null, role: string = 'cancel') {
    console.log('=== LLAMANDO MODAL DISMISS ===');
    console.log('Data a enviar:', data);
    console.log('Role:', role);
    this.modalCtrl.dismiss(data, role);
  }

  save() {
    console.log('=== SAVE BUTTON CLICKED ===');
    console.log('Form valid:', this.productForm.valid);
    console.log('Form value:', this.productForm.value);
    
    if (this.productForm.invalid) {
      console.log('Form is invalid, showing toast');
      this.showToast('Por favor complete todos los campos requeridos', 'warning');
      this.markFormGroupTouched();
      return;
    }

    const formValue = this.productForm.value;
    const productData: any = {
      name: formValue.name.trim(),
      description: formValue.description?.trim() || '',
      price: parseFloat(formValue.price),
      stock: parseInt(formValue.stock),
      type: formValue.type,
      categoryId: formValue.categoryId ? parseInt(formValue.categoryId, 10) : null
    };

    // Solo incluir código si el tipo es UNIQUE y tiene valor
    if (formValue.type === 'UNIQUE' && formValue.code && formValue.code.trim()) {
      productData.code = formValue.code.trim();
    }

    console.log('Enviando datos del producto:', productData);
    console.log('Cerrando modal con role: confirm');
    
    // Llamar al callback si existe
    if (this.onProductCreated) {
      console.log('=== LLAMANDO CALLBACK ===');
      this.onProductCreated(productData);
    }
    
    this.dismiss(productData, 'confirm');
  }

  private markFormGroupTouched() {
    Object.keys(this.productForm.controls).forEach(key => {
      const control = this.productForm.get(key);
      control?.markAsTouched();
    });
  }

  private async showToast(message: string, color: string = 'primary') {
    const toast = await this.toastCtrl.create({
      message,
      duration: 2000,
      color,
      position: 'bottom'
    });
    toast.present();
  }

  hasError(controlName: string, errorType: string): boolean {
    const control = this.productForm.get(controlName);
    return !!control && control.hasError(errorType) && (control.dirty || control.touched);
  }

  get isCodeRequired(): boolean {
    return this.productForm.get('type')?.value === 'UNIQUE';
  }

  get isStockDisabled(): boolean {
    return this.productForm.get('type')?.value === 'UNIQUE';
  }
}
