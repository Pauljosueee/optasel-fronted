import { Injectable } from '@angular/core';
import { BarcodeScanner } from '@capacitor-community/barcode-scanner';
import { AlertController, ToastController } from '@ionic/angular/standalone';

@Injectable({
  providedIn: 'root'
})
export class BarcodeScannerService {
  scanActive = false;

  constructor(
    private alertCtrl: AlertController,
    private toastCtrl: ToastController
  ) {}

  async checkPermission(): Promise<boolean> {
    try {
      // Comprobar o solicitar permiso
      const status = await BarcodeScanner.checkPermission({ force: false });

      if (status.granted) {
        // El usuario ya ha concedido permiso
        return true;
      }

      if (status.denied && !status.asked) {
        // Si se rechazó pero nunca se pidió, solicitar permiso
        const alert = await this.alertCtrl.create({
          header: 'Permiso de cámara',
          message: 'Por favor permita el acceso a la cámara para escanear códigos de barras.',
          buttons: [
            {
              text: 'Cancelar',
              role: 'cancel'
            },
            {
              text: 'Aceptar',
              handler: async () => {
                const requestPermission = await BarcodeScanner.checkPermission({ force: true });
                return requestPermission.granted || false;
              }
            }
          ]
        });

        await alert.present();
        return false;
      }

      if (status.denied && status.asked) {
        // Si se rechazó y ya se pidió, mostrar un mensaje para cambiar en configuración
        const alert = await this.alertCtrl.create({
          header: 'Permiso denegado',
          message: 'Por favor habilite el permiso de cámara en la configuración de su dispositivo.',
          buttons: ['OK']
        });

        await alert.present();
        return false;
      }

      return false;
    } catch (error) {
      console.error('Error al verificar permisos:', error);
      return false;
    }
  }

  async startScan(): Promise<string | null> {
    try {
      const allowed = await this.checkPermission();
      if (!allowed) return null;
      
      this.scanActive = true;
      document.body.classList.add('scanner-active');
      await BarcodeScanner.hideBackground();
      
      const result = await BarcodeScanner.startScan();
      this.stopScan();
      
      if (result.hasContent) {
        return result.content;
      }
      
      return null;
    } catch (error) {
      this.stopScan();
      const toast = await this.toastCtrl.create({
        message: 'Error al escanear: ' + (error instanceof Error ? error.message : String(error)),
        duration: 2000,
        position: 'bottom'
      });
      await toast.present();
      return null;
    }
  }

  stopScan() {
    BarcodeScanner.showBackground();
    BarcodeScanner.stopScan();
    document.body.classList.remove('scanner-active');
    this.scanActive = false;
  }

  async scan(): Promise<string | null> {
    try {
      const result = await this.startScan();
      
      if (result) {
        const toast = await this.toastCtrl.create({
          message: `Código escaneado: ${result}`,
          duration: 2000,
          position: 'bottom'
        });
        await toast.present();
        return result;
      }
      
      return null;
    } catch (error) {
      const toast = await this.toastCtrl.create({
        message: 'Error en el escáner: ' + (error instanceof Error ? error.message : String(error)),
        duration: 2000,
        position: 'bottom'
      });
      await toast.present();
      return null;
    }
  }
}
