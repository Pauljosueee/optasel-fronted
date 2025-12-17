// Este archivo existe para compatibilidad, pero el servicio principal es barcode-scanner.service.ts
// Re-exportamos el servicio principal para evitar problemas de importación
import { Injectable } from '@angular/core';
import { BarcodeScannerService } from './barcode-scanner.service';

@Injectable({
  providedIn: 'root'
})
export class BarcodeService extends BarcodeScannerService {
  // Extender la clase original para mantener compatibilidad
}
