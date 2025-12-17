import { Injectable, inject, Injector } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable, BehaviorSubject, map, catchError, throwError, tap } from 'rxjs';
import { jwtDecode } from 'jwt-decode';
import { environment } from '../../environments/environment';

// Interfaz para la respuesta estándar tipo { success, message, data }
export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

// Interfaz para la respuesta directa (cuando el backend devuelve directamente los datos)
export interface UserResponse {
  id: number;
  name: string;
  email: string;
  role: string;
  createdAt: string;
}

// Interfaz para respuesta de login que devuelve token directamente
export interface LoginResponse {
  token?: string;
  access_token?: string;  // Formato alternativo
  user?: {
    id: number;
    name: string;
    email: string;
    role: string;
  };
  role?: string;  // Respuesta directa con role
}

export interface JwtPayload {
  sub: string | number;  // ID de usuario (puede ser string o number)
  email?: string;
  name?: string;
  role?: string;
  exp: number;
  iat: number;
}

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  private http = inject(HttpClient);
  private injector = inject(Injector);
  private baseUrl = environment.apiUrl; // http://backend:3000/api
  private tokenSubject = new BehaviorSubject<string | null>(null);
  private roleSubject = new BehaviorSubject<string | null>(null);
  public token$ = this.tokenSubject.asObservable();
  public role$ = this.roleSubject.asObservable();

  constructor() {
    // Cargar token y rol del localStorage si existen
    this.autoLogin();
  }



  // Auto-login si hay token guardado
  autoLogin() {
    const token = localStorage.getItem('auth_token');
    const role = localStorage.getItem('user_role');
    
    if (token && !this.isTokenExpired(token)) {
      this.tokenSubject.next(token);
      if (role) {
        this.roleSubject.next(role);
      } else {
        // Si no hay rol guardado, intentar extraerlo del token
        const payload = this.getTokenPayload();
        if (payload?.role) {
          this.roleSubject.next(payload.role);
          localStorage.setItem('user_role', payload.role);
        }
      }
    } else if (token) {
      // Si el token ha expirado, eliminarlo
      this.logout();
    }
  }

  // Verifica si el token JWT ha expirado
  isTokenExpired(token: string): boolean {
    try {
      const decoded = jwtDecode<JwtPayload>(token);
      const expirationDate = decoded.exp * 1000; // Convertir a milisegundos
      return Date.now() > expirationDate;
    } catch (error) {
      console.error('Error al verificar token:', error);
      return true; // Si hay error, asumimos que el token es inválido
    }
  }

  // Verifica si el usuario está autenticado actualmente
  isAuthenticated(): Observable<boolean> {
    return this.token$.pipe(
      map(token => !!token && !this.isTokenExpired(token || ''))
    );
  }

  // Verifica si el usuario tiene el rol de administrador
  isAdmin(): Observable<boolean> {
    return this.role$.pipe(
      map(role => role === 'admin')
    );
  }
  
  // Verifica si el usuario tiene un rol específico
  hasRole(role: string): Observable<boolean> {
    // Convertir los roles para manejar tanto 'usuario' como 'user'
    const normalizedUserRole = (userRole: string | null): string => {
      if (userRole === 'user') return 'usuario';
      if (userRole === 'usuario') return 'usuario';
      return userRole || '';
    };
    
    const normalizedRole = (roleToCheck: string): string => {
      if (roleToCheck === 'user') return 'usuario';
      return roleToCheck;
    };
    
    return this.role$.pipe(
      map(userRole => normalizedUserRole(userRole) === normalizedRole(role))
    );
  }

  // Obtiene el payload del token JWT actual
  getTokenPayload(): JwtPayload | null {
    const token = this.tokenSubject.value;
    if (!token) return null;
    
    try {
      return jwtDecode<JwtPayload>(token);
    } catch {
      return null;
    }
  }

  // Obtiene el nombre de usuario del token o localStorage
  getUserName(): string {
    // Primero intentar obtener del localStorage
    const userData = localStorage.getItem('user_data');
    if (userData) {
      try {
        const user = JSON.parse(userData);
        if (user.name) {
          return user.name;
        }
      } catch (error) {
        console.error('Error al parsear datos de usuario:', error);
      }
    }
    
    // Si no se encuentra en localStorage, intentar obtener del token
    const payload = this.getTokenPayload();
    if (payload?.name) {
      return payload.name;
    }
    
    return 'Usuario';
  }

  // Obtiene el correo del usuario del token o localStorage
  getUserEmail(): string | null {
    // Primero intentar obtener del localStorage
    const userData = localStorage.getItem('user_data');
    if (userData) {
      try {
        const user = JSON.parse(userData);
        if (user.email) {
          return user.email;
        }
      } catch (error) {
        console.error('Error al parsear datos de usuario:', error);
      }
    }
    
    // Si no se encuentra en localStorage, intentar obtener del token
    const payload = this.getTokenPayload();
    if (payload?.email) {
      return payload.email;
    }
    
    return null;
  }

  // Obtiene el rol del usuario del token o del storage
  getUserRole(): string | null {
    // Normalizar el rol para la consistencia
    const normalizeRole = (role: string | null): string | null => {
      if (!role) return null;
      if (role === 'user') return 'usuario';
      return role;
    };
    
    // Primero intentar obtener del localStorage - user_data (tiene prioridad)
    const userData = localStorage.getItem('user_data');
    if (userData) {
      try {
        const user = JSON.parse(userData);
        if (user.role) {
          const normalizedRole = normalizeRole(user.role);
          this.roleSubject.next(normalizedRole);
          localStorage.setItem('user_role', normalizedRole || '');
          return normalizedRole;
        }
      } catch (error) {
        console.error('Error al parsear datos de usuario:', error);
      }
    }
    
    // Luego intentar obtener del BehaviorSubject (memoria)
    const roleFromMemory = this.roleSubject.value;
    if (roleFromMemory) return normalizeRole(roleFromMemory);
    
    // Luego intentar obtener del localStorage - auth
    const roleFromStorage = localStorage.getItem('user_role');
    if (roleFromStorage) {
      const normalizedRole = normalizeRole(roleFromStorage);
      this.roleSubject.next(normalizedRole);
      return normalizedRole;
    }
    
    // Finalmente intentar extraer del token
    const payload = this.getTokenPayload();
    if (payload?.role) {
      const normalizedRole = normalizeRole(payload.role);
      this.roleSubject.next(normalizedRole);
      if (normalizedRole) {
        localStorage.setItem('user_role', normalizedRole);
      }
      return normalizedRole;
    }
    
    return null;
  }

  // Headers para peticiones API
  private getHeaders(): HttpHeaders {
    const token = this.tokenSubject.value;
    let headers = new HttpHeaders({
      'Content-Type': 'application/json'
    });
    
    if (token) {
      headers = headers.set('Authorization', `Bearer ${token}`);
      console.log('🔑 Token JWT enviado en headers');
    } else {
      console.warn('⚠️ No hay token JWT disponible');
    }
    
    return headers;
  }

  // 🔐 AUTENTICACIÓN
  login(credentials: { email: string; password: string }): Observable<any> {
    console.log('🔐 API Service - Iniciando login con:', credentials.email);
    
    // No incluir Authorization header en login
    const headers = new HttpHeaders({
      'Content-Type': 'application/json'
    });
    
    return this.http.post<LoginResponse>(`${this.baseUrl}/auth/login`, credentials, {
      headers
    }).pipe(
      tap((response: LoginResponse) => {
        console.log('📥 Respuesta de login:', response);
        
        // Extraer token de la respuesta (puede venir como token o access_token)
        const token = response.access_token || response.token;
        
        if (token) {
          // Guardar el token
          localStorage.setItem('auth_token', token);
          this.tokenSubject.next(token);
          
          // Extraer y guardar el rol del token JWT
          const payload = this.getTokenPayload();
          if (payload?.role) {
            localStorage.setItem('user_role', payload.role);
            this.roleSubject.next(payload.role);
          }
          
          console.log('✅ Login exitoso - Token guardado');
        } else {
          console.error('❌ No se recibió token en la respuesta');
        }
      }),
      catchError(error => {
        console.error('❌ Error durante login:', error);
        
        if (error.status === 0) {
          return throwError(() => ({
            status: 0,
            error: {
              message: 'Error de conexión con el servidor. Verifique que el backend esté ejecutándose.'
            }
          }));
        }
        
        return throwError(() => error);
      })
    );
  }

  register(userData: any): Observable<any> {
    console.log('API Service - Iniciando registro para:', userData.email);
    
    // Adaptar el rol si es necesario para que coincida con el backend
    const adaptedUserData = {
      ...userData,
      role: userData.role === 'user' ? 'usuario' : userData.role
    };
    
    // Usar la ruta correcta para registro según estándar NestJS
    return this.http.post<any>(`${this.baseUrl}/auth/register`, adaptedUserData, {
      headers: this.getHeaders()
    }).pipe(
      catchError(error => {
        console.error('Error durante registro:', error);
        
        if (error.status === 0) {
          return throwError(() => ({
            status: 0,
            error: {
              message: 'Error de conexión con el servidor. Verifique que el backend esté ejecutándose.'
            }
          }));
        }
        
        return throwError(() => error);
      })
    );
  }

  // Establecer token y rol
  setToken(token: string, role?: string, userData?: any) {
    // Limpiar datos anteriores para evitar conflictos
    localStorage.removeItem('user_role');
    
    // Establecer el nuevo token
    localStorage.setItem('auth_token', token);
    this.tokenSubject.next(token);
    
    // Si se proporciona el rol, guardarlo también
    if (role) {
      // Normalizar el rol antes de guardarlo
      const normalizedRole = role === 'user' ? 'usuario' : role;
      localStorage.setItem('user_role', normalizedRole);
      this.roleSubject.next(normalizedRole);
    } else {
      // Intentar extraer el rol del token
      try {
        const decoded = jwtDecode<JwtPayload>(token);
        if (decoded.role) {
          const normalizedRole = decoded.role === 'user' ? 'usuario' : decoded.role;
          localStorage.setItem('user_role', normalizedRole);
          this.roleSubject.next(normalizedRole);
        }
      } catch (error) {
        console.error('Error al decodificar token para extraer rol:', error);
      }
    }
    
    // Guardar datos del usuario si se proporcionan
    if (userData) {
      localStorage.setItem('user_data', JSON.stringify(userData));
    }
  }

  // Cerrar sesión
  logout() {
    // Obtener datos del usuario antes de cerrar sesión para el log
    const userData = this.getUserData();
    
    // Limpiar completamente localStorage para asegurarnos de que no queden datos residuales
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user_role');
    localStorage.removeItem('user_data');
    
    // También eliminamos cualquier otro dato que pueda haber
    localStorage.removeItem('user_id');
    localStorage.removeItem('user_name');
    localStorage.removeItem('user_email');
    
    // Limpiar datos en memoria
    this.tokenSubject.next(null);
    this.roleSubject.next(null);
    
    // Si teníamos datos del usuario, registrar el logout
    if (userData) {
      // Importar e inyectar el LoggingService de forma lazy para evitar dependencias circulares
      import('./logging.service').then(module => {
        const injector = this.injector;
        if (injector) {
          const loggingService = injector.get(module.LoggingService);
          loggingService.logLogout(userData);
        }
      });
    }
    
    console.log('Sesión cerrada y datos limpiados completamente');
  }

  // 📦 PRODUCTOS
  getProducts(params?: any): Observable<ApiResponse<any[]>> {
    let httpParams = new HttpParams();
    if (params) {
      Object.keys(params).forEach(key => {
        if (params[key] !== null && params[key] !== undefined) {
          httpParams = httpParams.set(key, params[key]);
        }
      });
    }

    return this.http.get<ApiResponse<any[]>>(`${this.baseUrl}/products`, {
      headers: this.getHeaders(),
      params: httpParams
    }).pipe(
      catchError(error => {
        console.error('Error al obtener productos:', error);
        return throwError(() => error);
      })
    );
  }

  getProduct(id: number): Observable<ApiResponse<any>> {
    return this.http.get<ApiResponse<any>>(`${this.baseUrl}/products/${id}`, {
      headers: this.getHeaders()
    }).pipe(
      catchError(error => {
        console.error(`Error al obtener producto ${id}:`, error);
        return throwError(() => error);
      })
    );
  }

  createProduct(product: any): Observable<ApiResponse<any>> {
    console.log('Enviando datos de producto al servidor:', JSON.stringify(product));
    
    // Crear una copia del objeto para no modificar el original
    const productToSend = { ...product };
    
    // Validación previa de campos obligatorios
    if (!productToSend.name || !productToSend.type) {
      console.error('Error: Faltan campos obligatorios en el producto', {
        name: productToSend.name,
        type: productToSend.type
      });
      return throwError(() => ({
        status: 400,
        error: {
          message: 'Faltan campos obligatorios (name, type)'
        }
      }));
    }
    
    // Verificar que el código sea obligatorio solo para productos UNIQUE
    if (productToSend.type === 'UNIQUE' && !productToSend.code) {
      console.error('Error: Falta código obligatorio para producto UNIQUE');
      return throwError(() => ({
        status: 400,
        error: {
          message: 'El código es obligatorio para productos individuales (UNIQUE)'
        }
      }));
    }
    
    // Generar código automático para productos BULK si no se proporciona
    if (productToSend.type === 'BULK' && (!productToSend.code || productToSend.code.trim() === '')) {
      productToSend.code = 'BULK-' + Date.now().toString().substring(6);
      console.log('Código generado automáticamente para producto BULK:', productToSend.code);
    }
    
    // Asegurarse de que type tenga un valor válido
    if (productToSend.type !== 'UNIQUE' && productToSend.type !== 'BULK') {
      console.error(`Error: Tipo de producto inválido: ${productToSend.type}`);
      productToSend.type = 'UNIQUE'; // Valor por defecto
    }
    
    // Eliminar campos que no están en el DTO del backend
    delete productToSend.imageUrl;
    
    return this.http.post<ApiResponse<any>>(`${this.baseUrl}/products`, productToSend, {
      headers: this.getHeaders()
    }).pipe(
      tap(response => console.log('Respuesta exitosa del servidor:', response)),
      catchError(error => {
        console.error('Error al crear producto:', error);
        console.error('Detalles del error:', error.error);
        
        if (error.status === 400) {
          console.error('Error 400: Datos incorrectos enviados al servidor');
          console.error('Datos enviados:', JSON.stringify(productToSend));
        }
        
        return throwError(() => error);
      })
    );
  }

  updateProduct(id: number, product: any): Observable<ApiResponse<any>> {
    // Crear una copia del objeto para no modificar el original
    const productToSend = { ...product };
    
    console.log(`Iniciando actualización de producto con ID: ${id}`);
    console.log('Datos originales recibidos:', JSON.stringify(product));
    
    // Validación previa de campos obligatorios
    if (!productToSend.name || !productToSend.type) {
      console.error('Error: Faltan campos obligatorios en el producto', {
        name: productToSend.name,
        type: productToSend.type
      });
      return throwError(() => ({
        status: 400,
        error: {
          message: 'Faltan campos obligatorios (name, type)'
        }
      }));
    }
    
    // Para productos UNIQUE, si el código está vacío, eliminamos el campo para que el backend mantenga el existente
    // Solo validamos código faltante si es un producto completamente nuevo (que no debería pasar por este método)
    if (productToSend.type === 'UNIQUE' && productToSend.code !== undefined && productToSend.code.trim() === '') {
      delete productToSend.code;
      console.log('Eliminando campo code vacío para producto UNIQUE, se mantendrá el existente');
    }
    
    // Asegurarse de que los campos numéricos son números
    if (typeof productToSend.price === 'string') {
      productToSend.price = parseFloat(productToSend.price);
    }
    
    if (typeof productToSend.stock === 'string') {
      productToSend.stock = parseInt(productToSend.stock, 10);
    }
    
    if (productToSend.categoryId && typeof productToSend.categoryId === 'string') {
      productToSend.categoryId = parseInt(productToSend.categoryId, 10);
    }
    
    // Para productos BULK, el código es opcional
    // Si el código está presente pero vacío para un producto BULK, lo eliminamos
    if (productToSend.type === 'BULK' && productToSend.code !== undefined && productToSend.code.trim() === '') {
      delete productToSend.code;
      console.log('Eliminando campo code vacío para producto BULK, se mantendrá el existente');
    }
    
    // Eliminar campos que no están en el DTO del backend
    if ('imageUrl' in productToSend) {
      delete productToSend.imageUrl;
    }
    
    // Eliminar otros campos que no deberían enviarse
    delete productToSend.id; // El ID va en la URL, no en el cuerpo
    delete productToSend.__v; // Campo de versión de MongoDB si existe
    delete productToSend.createdAt; // Campos de auditoría
    delete productToSend.updatedAt;
    
    console.log('Datos finales para actualizar producto:', JSON.stringify(productToSend));
    
    const url = `${this.baseUrl}/products/${id}`;
    console.log('URL de actualización:', url);
    
    return this.http.put<ApiResponse<any>>(url, productToSend, {
      headers: this.getHeaders()
    }).pipe(
      tap(response => {
        console.log('Respuesta exitosa al actualizar producto:', response);
      }),
      catchError(error => {
        console.error(`Error al actualizar producto ${id}:`, error);
        
        if (error.error) {
          console.error('Detalles del error del servidor:', error.error);
        }
        
        if (error.status === 0) {
          console.error('Error de conexión. Verifique que el backend esté ejecutándose.');
        } else if (error.status === 404) {
          console.error('Producto no encontrado (404)');
        } else if (error.status === 400) {
          console.error('Error de validación (400):', error.error?.message || 'Datos incorrectos');
        } else if (error.status === 401 || error.status === 403) {
          console.error('Error de autenticación o autorización');
        } else {
          console.error('Error del servidor:', error.status);
        }
        
        console.error('Datos enviados:', JSON.stringify(productToSend));
        
        // Devolver un mensaje de error más descriptivo
        const errorMessage = error.error?.message || 
                            (error.status === 0 ? 'Error de conexión con el servidor' : 
                             error.status === 404 ? 'Producto no encontrado' : 
                             'Error al actualizar el producto');
        
        return throwError(() => ({
          ...error,
          userMessage: errorMessage
        }));
      })
    );
  }

  deleteProduct(id: number): Observable<ApiResponse<any>> {
    console.log(`🗑️ Intentando eliminar producto ID: ${id}`);
    console.log(`🔗 URL: ${this.baseUrl}/products/${id}`);
    
    return this.http.delete<ApiResponse<any>>(`${this.baseUrl}/products/${id}`, {
      headers: this.getHeaders()
    }).pipe(
      tap(response => {
        console.log(`✅ Producto ${id} eliminado exitosamente:`, response);
      }),
      catchError(error => {
        console.error(`❌ Error al eliminar producto ${id}:`, error);
        console.error(`📋 Status: ${error.status}`);
        console.error(`📋 Status Text: ${error.statusText}`);
        console.error(`📋 Error Message:`, error.error);
        console.error(`📋 Error Details:`, JSON.stringify(error.error, null, 2));
        return throwError(() => error);
      })
    );
  }

  // Método para retirar cantidades parciales de un producto
  removeProductQuantity(id: number, removalData: {
    quantity: number;
    reason: string;
    notes?: string;
  }): Observable<ApiResponse<any>> {
    return this.http.patch<ApiResponse<any>>(`${this.baseUrl}/products/${id}/remove`, removalData, {
      headers: this.getHeaders()
    }).pipe(
      tap(response => {
        console.log(`Retiro parcial de producto ${id}:`, response);
      }),
      catchError(error => {
        console.error(`Error al retirar cantidad del producto ${id}:`, error);
        
        // Log detallado del error
        if (error.status === 0) {
          console.error('Error de conexión con el servidor');
        } else if (error.status === 404) {
          console.error('Producto no encontrado (404)');
        } else if (error.status === 400) {
          console.error('Error de validación (400):', error.error?.message || 'Datos incorrectos');
        } else if (error.status === 401 || error.status === 403) {
          console.error('Error de autenticación o autorización');
        } else {
          console.error('Error del servidor:', error.status);
        }
        
        console.error('Datos enviados:', JSON.stringify(removalData));
        
        // Devolver un mensaje de error más descriptivo
        const errorMessage = error.error?.message || 
                            (error.status === 0 ? 'Error de conexión con el servidor' : 
                             error.status === 404 ? 'Producto no encontrado' : 
                             error.status === 400 ? 'Cantidad inválida o producto sin stock suficiente' :
                             'Error al retirar cantidad del producto');
        
        return throwError(() => ({
          ...error,
          userMessage: errorMessage
        }));
      })
    );
  }

  scanProduct(code: string): Observable<ApiResponse<any>> {
    return this.http.get<ApiResponse<any>>(`${this.baseUrl}/products/code/${code}`, {
      headers: this.getHeaders()
    }).pipe(
      catchError(error => {
        console.error(`Error al escanear producto ${code}:`, error);
        return throwError(() => error);
      })
    );
  }

  // Métodos para el historial/logs
  getLogs(filters?: any): Observable<ApiResponse<any[]>> {
    let params = new HttpParams();
    
    if (filters) {
      if (filters.userId) params = params.set('userId', filters.userId.toString());
      if (filters.action) params = params.set('action', filters.action);
      if (filters.entity) params = params.set('entity', filters.entity);
      if (filters.search) params = params.set('search', filters.search);
      if (filters.page) params = params.set('page', filters.page.toString());
      if (filters.limit) params = params.set('limit', filters.limit.toString());
    }

    return this.http.get<any>(`${this.baseUrl}/logs`, {
      headers: this.getHeaders(),
      params
    }).pipe(
      map(response => {
        // El backend devuelve { logs: [...], totalLogs: number }
        // Convertimos a la estructura esperada por el frontend
        return {
          success: true,
          message: 'Logs obtenidos correctamente',
          data: response.logs || [],
          total: response.totalLogs || 0,
          hasMore: response.logs ? response.logs.length === (filters?.limit || 50) : false
        };
      }),
      tap(response => {
        console.log('✅ Logs obtenidos del backend:', response);
      }),
      catchError(error => {
        console.error('❌ Error al obtener logs del backend:', error);
        return throwError(() => error);
      })
    );
  }

  createLog(logData: {
    action: string;
    entity: string;
    entityId?: number;
    entityName?: string;
    description: string;
    details?: any;
  }): Observable<ApiResponse<any>> {
    return this.http.post<any>(`${this.baseUrl}/logs`, logData, {
      headers: this.getHeaders()
    }).pipe(
      map(response => {
        // El backend puede devolver diferentes estructuras, normalizamos
        return {
          success: true,
          message: 'Log creado correctamente',
          data: response.log || response.data || response
        };
      }),
      tap(response => {
        console.log('✅ Log creado en backend:', response);
      }),
      catchError(error => {
        console.error('❌ Error al crear log en backend:', error);
        return throwError(() => error);
      })
    );
  }

  exportLogs(filters?: any): Observable<Blob> {
    let params = new HttpParams();
    
    if (filters) {
      if (filters.startDate) params = params.set('startDate', filters.startDate);
      if (filters.endDate) params = params.set('endDate', filters.endDate);
      if (filters.userId) params = params.set('userId', filters.userId.toString());
      if (filters.action) params = params.set('action', filters.action);
      if (filters.entity) params = params.set('entity', filters.entity);
    }

    return this.http.get(`${this.baseUrl}/logs/export`, {
      headers: this.getHeaders(),
      params,
      responseType: 'blob'
    }).pipe(
      catchError(error => {
        console.error('Error al exportar logs:', error);
        return throwError(() => error);
      })
    );
  }

  // Nuevos métodos para el manejo de códigos de barras
  getProductByBarcode(barcode: string): Observable<ApiResponse<any>> {
    return this.http.get<ApiResponse<any>>(`${this.baseUrl}/products/barcode/${barcode}`, {
      headers: this.getHeaders()
    }).pipe(
      catchError(error => {
        console.error(`Error al obtener producto por código de barras ${barcode}:`, error);
        return throwError(() => error);
      })
    );
  }

  scanProductByAnyCode(code: string): Observable<ApiResponse<any>> {
    return this.http.get<ApiResponse<any>>(`${this.baseUrl}/products/scan/${code}`, {
      headers: this.getHeaders()
    }).pipe(
      catchError(error => {
        console.error(`Error al escanear producto por cualquier código ${code}:`, error);
        return throwError(() => error);
      })
    );
  }

  validateProductCode(code: string): Observable<ApiResponse<any>> {
    return this.http.get<ApiResponse<any>>(`${this.baseUrl}/products/validate-code/${code}`, {
      headers: this.getHeaders()
    }).pipe(
      catchError(error => {
        console.error(`Error al validar código de producto ${code}:`, error);
        return throwError(() => error);
      })
    );
  }

  // 📂 CATEGORÍAS
  getCategories(): Observable<ApiResponse<any[]>> {
    return this.http.get<ApiResponse<any[]>>(`${this.baseUrl}/categories`, {
      headers: this.getHeaders()
    }).pipe(
      catchError(error => {
        console.error('Error al obtener categorías:', error);
        return throwError(() => error);
      })
    );
  }

  getCategory(id: number): Observable<ApiResponse<any>> {
    return this.http.get<ApiResponse<any>>(`${this.baseUrl}/categories/${id}`, {
      headers: this.getHeaders()
    }).pipe(
      catchError(error => {
        console.error(`Error al obtener categoría ${id}:`, error);
        return throwError(() => error);
      })
    );
  }

  createCategory(category: any): Observable<ApiResponse<any>> {
    return this.http.post<ApiResponse<any>>(`${this.baseUrl}/categories`, category, {
      headers: this.getHeaders()
    }).pipe(
      catchError(error => {
        console.error('Error al crear categoría:', error);
        return throwError(() => error);
      })
    );
  }

  updateCategory(id: number, category: any): Observable<ApiResponse<any>> {
    return this.http.put<ApiResponse<any>>(`${this.baseUrl}/categories/${id}`, category, {
      headers: this.getHeaders()
    }).pipe(
      catchError(error => {
        console.error(`Error al actualizar categoría ${id}:`, error);
        return throwError(() => error);
      })
    );
  }

  deleteCategory(id: number): Observable<ApiResponse<any>> {
    return this.http.delete<ApiResponse<any>>(`${this.baseUrl}/categories/${id}`, {
      headers: this.getHeaders()
    }).pipe(
      catchError(error => {
        console.error(`Error al eliminar categoría ${id}:`, error);
        return throwError(() => error);
      })
    );
  }

  // 📋 INVENTARIO
  getInventoryMovements(): Observable<ApiResponse<any[]>> {
    return this.http.get<ApiResponse<any[]>>(`${this.baseUrl}/inventory`, {
      headers: this.getHeaders()
    }).pipe(
      catchError(error => {
        console.error('Error al obtener movimientos de inventario:', error);
        return throwError(() => error);
      })
    );
  }

  registerMovement(movement: any): Observable<ApiResponse<any>> {
    return this.http.post<ApiResponse<any>>(`${this.baseUrl}/inventory/movement`, movement, {
      headers: this.getHeaders()
    }).pipe(
      catchError(error => {
        console.error('Error al registrar movimiento:', error);
        return throwError(() => error);
      })
    );
  }

  getProductStock(code: string): Observable<ApiResponse<any>> {
    return this.http.get<ApiResponse<any>>(`${this.baseUrl}/inventory/product/${code}/stock`, {
      headers: this.getHeaders()
    }).pipe(
      catchError(error => {
        console.error(`Error al obtener stock del producto ${code}:`, error);
        return throwError(() => error);
      })
    );
  }

  // Obtener datos completos del usuario actual
  getUserData(): Observable<any> {
    // Intentar obtener ID de usuario
    const userData = localStorage.getItem('user_data');
    let userId: any = null;
    
    if (userData) {
      try {
        const user = JSON.parse(userData);
        userId = user.id;
      } catch (error) {
        console.error('Error al parsear datos de usuario:', error);
      }
    }
    
    // Si tenemos ID, intentamos obtener los datos del usuario
    if (userId) {
      return this.http.get<ApiResponse<any>>(`${this.baseUrl}/users/${userId}`, {
        headers: this.getHeaders()
      }).pipe(
        map(response => {
          // Si es una respuesta estándar de la API con estructura data
          if (response && response.data) {
            return response.data;
          }
          // Si es una respuesta directa del usuario
          return response;
        }),
        catchError(error => {
          console.error(`Error al obtener datos de usuario ${userId}:`, error);
          
          // Si falla, devolvemos los datos que ya tenemos en localStorage
          if (userData) {
            try {
              return new Observable(observer => {
                observer.next(JSON.parse(userData));
                observer.complete();
              });
            } catch (e) {
              console.error('Error al parsear datos de usuario del localStorage:', e);
            }
          }
          
          // Crear un objeto básico con la información del token
          const payload = this.getTokenPayload();
          if (payload) {
            const basicUserData = {
              id: payload.sub,
              email: payload.email || this.getUserEmail(),
              name: payload.name || this.getUserName(),
              role: payload.role || this.getUserRole() || 'usuario'
            };
            return new Observable(observer => {
              observer.next(basicUserData);
              observer.complete();
            });
          }
          
          return throwError(() => error);
        })
      );
    } else {
      // Si no tenemos ID, devolvemos un observable con los datos que tengamos
      return new Observable(observer => {
        // Crear un objeto básico con la información disponible
        const basicUserData = {
          id: Math.floor(Math.random() * 1000), // ID temporal
          email: this.getUserEmail(),
          name: this.getUserName(),
          role: this.getUserRole() || 'usuario'
        };
        observer.next(basicUserData);
        observer.complete();
      });
    }
  }

  // 👤 USUARIOS (para administradores)
  getCurrentUser(): Promise<ApiResponse<any>> {
    return new Promise((resolve, reject) => {
      this.http.get<ApiResponse<any>>(`${this.baseUrl}/users/me`, {
        headers: this.getHeaders()
      }).pipe(
        catchError(error => {
          console.error('Error al obtener perfil del usuario actual:', error);
          return throwError(() => error);
        })
      ).subscribe({
        next: (response) => resolve(response),
        error: (error) => reject(error)
      });
    });
  }

  getUsers(): Observable<ApiResponse<any[]>> {
    return this.http.get<ApiResponse<any[]>>(`${this.baseUrl}/users`, {
      headers: this.getHeaders()
    }).pipe(
      catchError(error => {
        console.error('Error al obtener usuarios:', error);
        return throwError(() => error);
      })
    );
  }

  getUser(id: number): Observable<ApiResponse<any>> {
    return this.http.get<ApiResponse<any>>(`${this.baseUrl}/users/${id}`, {
      headers: this.getHeaders()
    }).pipe(
      catchError(error => {
        console.error(`Error al obtener usuario ${id}:`, error);
        return throwError(() => error);
      })
    );
  }

  updateUser(id: number, userData: any): Observable<ApiResponse<any>> {
    return this.http.put<ApiResponse<any>>(`${this.baseUrl}/users/${id}`, userData, {
      headers: this.getHeaders()
    }).pipe(
      catchError(error => {
        console.error(`Error al actualizar usuario ${id}:`, error);
        return throwError(() => error);
      })
    );
  }

  deleteUser(id: number): Observable<ApiResponse<any>> {
    return this.http.delete<ApiResponse<any>>(`${this.baseUrl}/users/${id}`, {
      headers: this.getHeaders()
    }).pipe(
      catchError(error => {
        console.error(`Error al eliminar usuario ${id}:`, error);
        return throwError(() => error);
      })
    );
  }

  // Métodos de verificación y testeo
  checkServerHealth(): Observable<ApiResponse<any>> {
    return this.http.get<ApiResponse<any>>(`${this.baseUrl}/health`, { 
      headers: this.getHeaders() 
    }).pipe(
      catchError(error => {
        console.error('Error al verificar estado del servidor:', error);
        return throwError(() => error);
      })
    );
  }
}