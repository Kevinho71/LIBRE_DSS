import { Empresa, Usuario, Transaccion, RolUsuario } from './entities';

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface UserSummaryDto {
  id: string;
  nombre: string;
  email: string;
  rol: 'administrador' | 'operador' | string;
  createdAt: string;
}

export interface EmpresaSummaryDto {
  id: string;
  nombre: string;
  nit: string | null;
  plan: 'gratuito' | 'pago' | string;
  createdAt: string;
}

export interface AuthResponseDto {
  token: string;
  usuario: UserSummaryDto;
  empresa: EmpresaSummaryDto;
}

export interface RegisterDto {
  nombreEmpresa: string;
  nit?: string | null;
  plan?: 'gratuito' | 'pago';
  nombreUsuario: string;
  email: string;
  password: string;
  aceptaTerminos?: boolean;
}

export interface AppErrorResponse {
  error: string;
  message: string;
  details?: Record<string, string[] | string>;
}

// ==========================================
// Dashboard ejecutivo (Sprint 6 — LIB-42)
// ==========================================

export interface MermasMes {
  cantidad: number;
  valorEstimado: number;
}

export interface ResumenVentas {
  monto: number;
  unidades: number;
  notas: number;
}

export interface VentaDiaria {
  fecha: string;
  monto: number;
}

export interface VentasDashboard {
  hoy: ResumenVentas;
  mes: ResumenVentas;
  /** Monto vendido por día, de más antiguo a más reciente (incluye días sin ventas). */
  ultimos7Dias: VentaDiaria[];
}

export interface DashboardKpis {
  fecha: string;
  plan: string;
  limiteSku: number | null;
  productosActivos: number;
  valorInventario: number;
  skusEnAlerta: number;
  mermasMes: MermasMes;
  ahorroEstimadoProyectado: number;
  ventas: VentasDashboard;
}

// ==========================================
// Gestión de usuarios y roles (Sprint 6 — LIB-43)
// ==========================================

export interface UsuarioGestionDto {
  id: string;
  nombre: string;
  email: string;
  rol: RolUsuario;
  createdAt: string;
}

export interface ListadoUsuariosResponse {
  items: UsuarioGestionDto[];
  total: number;
}

export interface CrearUsuarioDTO {
  nombre: string;
  email: string;
  password: string;
  rol: RolUsuario;
}

export interface ActualizarRolDTO {
  rol: RolUsuario;
}

export interface LoginResponse {
  token: string;
  usuario: Omit<Usuario, 'passwordHash'>;
  empresa: Empresa;
}

export interface RegisterEmpresaRequest {
  nombreEmpresa: string;
  nit?: string;
  plan: 'gratuito' | 'pago';
  nombreAdmin: string;
  emailAdmin: string;
  passwordAdmin: string;
}

export interface RegistrarTransaccionDTO {
  notaId?: string;
  productoId: string;
  tipo: Transaccion['tipo'];
  cantidad: number;
  costoUnitarioHistorico?: number;
  precioVentaHistorico?: number;
  motivo?: string;
  estadoPago?: Transaccion['estadoPago'];
  llaveIdempotencia?: string;
  fechaEvento: string;
}

export interface RecalculoDssResponse {
  empresaId: string;
  productosCalculados: number;
  fechaCalculo: string;
}

// ==========================================
// DTOs Fase 6: CSV, Consolidación, Explicador, Reporte de Costos
// ==========================================

export interface OmitidoCsvItem {
  fila: number;
  sku: string | null;
  motivo: 'SKU_DUPLICADO' | 'LIMITE_SKUS';
}

export interface ImportarCsvResponse {
  importados: number;
  omitidos: number;
  avisoFreemium: string | null;
  omitidosDetalle: OmitidoCsvItem[];
}

export interface LineaSugeridaConsolidacionDTO {
  productoId: string;
  sku: string | null;
  nombre: string;
  categoriaAbc: 'A' | 'B' | 'C';
  stockActual: number;
  enTransito: number;
  posicionInventario: number;
  ropCalculado: number;
  eoqSugerido: number;
}

export interface SugerenciaProveedorResponse {
  proveedorId: string;
  nombreProveedor: string;
  costoPedido: number;
  totalLineas: number;
  ahorroEstimado: number;
  lineas: LineaSugeridaConsolidacionDTO[];
}

export interface ExplicacionAlertaResponse {
  productoId: string;
  sku: string | null;
  nombre: string;
  explicacion: string;
  fuente: 'gemini' | 'plantilla';
}

export interface AnalisisAlertasResponse {
  totalAlertas: number;
  analisis: string;
  fuente: 'gemini' | 'plantilla';
}

export interface ComparativoPoliticaDTO {
  nombre: string;
  costoOrdenar: number;
  costoMantener: number;
  costoVentaPerdida: number;
  costoTotal: number;
  nivelServicio: number;
  numeroPedidos: number;
}

export interface ResumenSkuReporteCostosDTO {
  productoId: string;
  sku: string | null;
  nombre: string;
  dias: number;
  demandaTotal: number;
  politicaEmpirica: ComparativoPoliticaDTO;
  politicaDss: ComparativoPoliticaDTO;
  ahorro: number;
  ahorroPorcentual: number;
}

export interface ReporteCostosResponse {
  fechaGeneracion: string;
  diasAnalizados: number;
  totalProductos: number;
  politicaEmpirica: ComparativoPoliticaDTO;
  politicaDss: ComparativoPoliticaDTO;
  ahorroTotal: number;
  ahorroPorcentual: number;
  conclusion: string;
  productos: ResumenSkuReporteCostosDTO[];
}
