export type ModoIngesta = 'venta' | 'inventario';

export interface ItemExtraidoCrudo {
  descripcion: string;
  cantidad: number;
  precioUnitario?: number | null;
  costoUnitario?: number | null;
}

export interface ExtraccionRecibo {
  fecha?: string | null;
  items: ItemExtraidoCrudo[];
}

export interface ItemMatcheado {
  descripcion: string;
  cantidad: number;
  precioUnitario: number | null;
  costoUnitario?: number | null;
  /** Precio de venta y costo actuales del producto del catálogo con el que coincidió (null si no hay coincidencia). */
  precioCatalogo?: number | null;
  costoCatalogo?: number | null;
  productoId: string | null;
  nombreProducto: string | null;
  sku: string | null;
  similitud: number | null;
}

export interface ExtraerIngestaDto {
  s3Key: string;
  modo?: ModoIngesta;
  fechaHora?: string;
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

export interface ResultadoExtraccion {
  ingestaId: string;
  estado: 'pendiente';
  fechaSugerida: string | null;
  items: ItemMatcheado[];
}

export interface ResultadoConfirmacion {
  ingestaId: string;
  estado: 'confirmada';
  transaccionesCreadas: number;
  yaConfirmada: boolean;
}
