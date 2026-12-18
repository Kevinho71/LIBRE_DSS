import { CategoriaAbc, PoliticaRevision } from './entities';

// ==========================================
// Clasificación ABC (Sprint 3 — LIB-29 / LIB-30)
// ==========================================

export interface ResumenClaseAbc {
  categoria: CategoriaAbc;
  cantidadProductos: number;
  valorConsumo: number;
  porcentajeValor: number;
}

export interface ResumenAbc {
  jobId: string | null;
  totalProductos: number;
  valorConsumoTotal: number;
  fechaCalculo: string | null;
  clases: ResumenClaseAbc[];
}

export interface FilaPareto {
  productoId: string;
  sku: string | null;
  nombre: string;
  categoria: CategoriaAbc;
  valorConsumoAnual: number;
  porcentajeValor: number;
  porcentajeAcumulado: number;
}

export interface ReportePareto {
  jobId: string | null;
  totalProductos: number;
  valorConsumoTotal: number;
  fechaCalculo: string | null;
  filas: FilaPareto[];
}

export interface ResultadoRecalculoAbc {
  jobId: string;
  totalProductos: number;
  valorConsumoTotal: number;
  fechaCalculo: string;
}

// ==========================================
// Motor EOQ, ROP y alertas de reabastecimiento (Sprint 4 — LIB-33 a LIB-36)
// ==========================================

export interface AlertaReabastecimiento {
  productoId: string;
  sku: string | null;
  nombre: string;
  categoriaAbc: CategoriaAbc;
  stockActual: number;
  enTransito: number;
  posicionInventario: number;
  ropCalculado: number;
  stockSeguridad: number;
  eoqSugerido: number;
  deficit: number; // unidades bajo el ROP (rop - posición de inventario, >= 0)
}

export interface CriticidadAlertas {
  categoria: CategoriaAbc;
  cantidad: number;
}

export interface PanelAlertas {
  totalAlertas: number;
  porCriticidad: CriticidadAlertas[];
  alertas: AlertaReabastecimiento[];
}

export interface ResultadoRecalculoEoqRop {
  jobId: string;
  productosProcesados: number;
  productosConParametrosCuantitativos: number;
  fechaCalculo: string;
}

// ==========================================
// Ingesta asistida por IA con validación humana (Sprint 3 — LIB-32)
// ==========================================

export interface ItemMatcheado {
  descripcion: string;
  cantidad: number;
  precioUnitario: number | null;
  /** Solo en la lectura de inventario: costo de compra unitario si es visible. */
  costoUnitario?: number | null;
  /** Precio de venta y costo actuales del producto del catálogo con el que coincidió. */
  precioCatalogo?: number | null;
  costoCatalogo?: number | null;
  productoId: string | null;
  nombreProducto: string | null;
  sku: string | null;
  similitud: number | null;
}

/** `venta`: cuaderno o recibo de ventas. `inventario`: lista de productos con stock (sin ventas). */
export type ModoIngesta = 'venta' | 'inventario';

export interface ExtraerIngestaRequest {
  s3Key: string;
  modo?: ModoIngesta;
}

export interface ResultadoExtraccion {
  ingestaId: string;
  estado: 'pendiente';
  fechaSugerida: string | null;
  items: ItemMatcheado[];
}

export interface ConfirmarIngestaItemDto {
  productoId: string;
  cantidad: number;
  precioVenta?: number;
}

export interface ConfirmarIngestaDto {
  fechaEvento: string;
  items: ConfirmarIngestaItemDto[];
}

export interface ResultadoConfirmacion {
  ingestaId: string;
  estado: 'confirmada';
  transaccionesCreadas: number;
  yaConfirmada: boolean;
}

// ==========================================
// Sistemas P/Q y arranque en frío (Sprint 5 — LIB-37 a LIB-41)
// ==========================================

/** Fase del ciclo de vida del SKU: 1 (Min/Max), 2 (recopilación), 3 (activo). */
export type FaseArranque = 1 | 2 | 3;

export type TipoAlertaMinMax = 'bajo_minimo' | 'sobre_maximo';

export interface ItemSistema {
  productoId: string;
  sku: string | null;
  nombre: string;
  categoriaAbc: CategoriaAbc;
  politica: PoliticaRevision;
  faseArranque: FaseArranque;
  cuantitativoHabilitado: boolean;
  diasHistorial: number;
  diasConVenta: number;
  eoqCalculado: number | null;
  ropCalculado: number | null;
  stockSeguridadCalculado: number | null;
  intervaloRevisionDias: number | null;
  nivelObjetivoT: number | null;
  stockMinimoManual: number | null;
  stockMaximoManual: number | null;
}

export interface ListadoSistemas {
  totalProductos: number;
  items: ItemSistema[];
}

export interface ResultadoAsignacionSistemas {
  jobId: string;
  totalProductos: number;
  productosQ: number;
  productosP: number;
  enFase3: number;
  fechaCalculo: string;
}

export interface AlertaMinMax {
  productoId: string;
  sku: string | null;
  nombre: string;
  faseArranque: FaseArranque;
  tipo: TipoAlertaMinMax;
  stockActual: number;
  stockMinimoManual: number | null;
  stockMaximoManual: number | null;
  cantidadSugerida: number;
}

export interface PanelAlertasMinMax {
  totalAlertas: number;
  alertas: AlertaMinMax[];
}

// ==========================================
// Recálculo completo y sugerencias de revisión periódica (Sistema P)
// ==========================================

/** Resultado de ejecutar ABC → EOQ/ROP → sistemas P/Q en orden y con el mismo jobId. */
export interface ResultadoRecalculoCompleto {
  jobId: string;
  abc: ResultadoRecalculoAbc;
  eoqRop: ResultadoRecalculoEoqRop;
  sistemas: ResultadoAsignacionSistemas;
  fechaCalculo: string;
}

/** Pedido sugerido de un producto del Sistema P: q = T − posición de inventario. */
export interface SugerenciaRevisionPeriodica {
  productoId: string;
  sku: string | null;
  nombre: string;
  categoriaAbc: CategoriaAbc;
  faseArranque: FaseArranque;
  cuantitativoHabilitado: boolean;
  intervaloRevisionDias: number | null;
  nivelObjetivoT: number;
  stockActual: number;
  enTransito: number;
  posicionInventario: number;
  cantidadSugerida: number;
}

export interface PanelRevisionPeriodica {
  totalSugerencias: number;
  sugerencias: SugerenciaRevisionPeriodica[];
}
