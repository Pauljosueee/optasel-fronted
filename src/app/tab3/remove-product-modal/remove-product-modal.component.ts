import { Component, OnInit, Input } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ToastController } from '@ionic/angular';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import {
  IonContent,
  IonHeader,
  IonTitle,
  IonToolbar,
  IonButton,
  IonButtons,
  IonIcon,
  IonItem,
  IonLabel,
  IonTextarea,
  IonGrid,
  IonRow,
  IonCol,
  IonSelect,
  IonSelectOption,
  IonNote
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { closeOutline, removeCircleOutline, warningOutline } from 'ionicons/icons';

@Component({
  selector: 'app-remove-product-modal',
  templateUrl: './remove-product-modal.component.html',
  styleUrls: ['./remove-product-modal.component.scss'],
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    IonContent,
    IonHeader,
    IonTitle,
    IonToolbar,
    IonButton,
    IonButtons,
    IonIcon,
    IonItem,
    IonLabel,
    IonTextarea,
    IonGrid,
    IonRow,
    IonCol,
    IonSelect,
    IonSelectOption,
    IonNote
  ]
})
export class RemoveProductModalComponent implements OnInit {
  @Input() product: any;
  @Input() onClose!: (data?: any, role?: string) => void;
  
  removeForm!: FormGroup;
  quantityOptions: number[] = [];

  constructor(
    private formBuilder: FormBuilder,
    private toastController: ToastController
  ) {
    addIcons({ closeOutline, removeCircleOutline, warningOutline });
  }

  ngOnInit() {
    console.log('=== MODAL COMPONENT INICIALIZANDO ===');
    console.log('Product recibido:', this.product);
    console.log('onClose function:', this.onClose);
    this.initializeForm();
    this.generateQuantityOptions();
  }

  initializeForm() {
    this.removeForm = this.formBuilder.group({
      quantity: [1, [Validators.required, Validators.min(1)]],
      reason: ['', [Validators.required, Validators.minLength(10)]]
    });

    // Agregar validador personalizado para cantidad máxima
    if (this.product && this.product.stock) {
      this.removeForm.get('quantity')?.setValidators([
        Validators.required,
        Validators.min(1),
        Validators.max(this.product.stock)
      ]);
    }
  }

  generateQuantityOptions() {
    if (this.product && this.product.stock) {
      this.quantityOptions = [];
      for (let i = 1; i <= this.product.stock; i++) {
        this.quantityOptions.push(i);
      }
    }
  }

  closeModal() {
    console.log('=== CERRANDO MODAL ===');
    console.log('onClose function disponible:', !!this.onClose);
    if (this.onClose) {
      this.onClose();
    } else {
      console.error('onClose function no está disponible');
    }
  }

  async removeProduct() {
    console.log('=== RETIRANDO PRODUCTO ===');
    console.log('Form válido:', this.removeForm.valid);
    console.log('onClose function disponible:', !!this.onClose);
    
    if (this.removeForm.invalid) {
      this.markFormGroupTouched(this.removeForm);
      this.showToast('Por favor, complete todos los campos correctamente', 'warning');
      return;
    }

    const formData = this.removeForm.value;
    const result = {
      productId: this.product.id,
      quantity: formData.quantity,
      reason: formData.reason,
      willDeleteCompletely: formData.quantity === this.product.stock
    };

    console.log('Resultado a enviar:', result);
    if (this.onClose) {
      this.onClose(result, 'confirm');
    } else {
      console.error('onClose function no está disponible para enviar resultado');
    }
  }

  private markFormGroupTouched(formGroup: FormGroup) {
    Object.keys(formGroup.controls).forEach(field => {
      const control = formGroup.get(field);
      control?.markAsTouched({ onlySelf: true });
    });
  }

  private async showToast(message: string, color: string) {
    const toast = await this.toastController.create({
      message,
      duration: 3000,
      color,
      position: 'top'
    });
    toast.present();
  }

  // Método para obtener el texto del mensaje de confirmación
  getConfirmationMessage(): string {
    const quantity = this.removeForm.get('quantity')?.value || 0;
    if (quantity === this.product?.stock) {
      return `Esto eliminará completamente el producto "${this.product?.name}" del inventario.`;
    }
    return `Esto reducirá el stock de "${this.product?.name}" de ${this.product?.stock} a ${this.product?.stock - quantity} unidades.`;
  }

  // Validadores personalizados
  isFieldInvalid(fieldName: string): boolean {
    const field = this.removeForm.get(fieldName);
    return !!(field && field.invalid && field.touched);
  }

  getFieldError(fieldName: string): string {
    const field = this.removeForm.get(fieldName);
    if (field && field.errors && field.touched) {
      if (field.errors['required']) {
        return `${fieldName === 'reason' ? 'La razón' : 'La cantidad'} es obligatoria`;
      }
      if (field.errors['min']) {
        return 'La cantidad debe ser mayor a 0';
      }
      if (field.errors['max']) {
        return `No puedes retirar más de ${this.product?.stock} unidades`;
      }
      if (field.errors['minlength']) {
        return 'La razón debe tener al menos 10 caracteres';
      }
    }
    return '';
  }
}