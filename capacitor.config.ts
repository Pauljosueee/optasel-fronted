import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'io.ionic.starter',
  appName: 'Inventario',
  webDir: 'www',
  server: {
    androidScheme: 'https'
  },
  plugins: {
    BarcodeScanner: {
      presentInlineCamera: true,
      // Especificar formato de código soportado
      cameraDirection: 'back',
      // Incluir explícitamente los formatos que quieres soportar
      formats: ['QR_CODE', 'EAN_13', 'EAN_8', 'CODE_39', 'CODE_128', 'UPC_A', 'UPC_E'],
      // Si quieres que se vea la cámara en línea 
      useBlackBackground: true
    }
  },
  // Permitir HTTP
  ios: {
    limitsNavigationsToAppBoundDomains: false
  },
  android: {
    allowMixedContent: true
  }
};

export default config;
