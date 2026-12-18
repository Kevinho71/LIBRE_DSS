import { env } from '../../shared/utils/env';
import { logger } from '../../shared/utils/logger';
import { leerObjetoComoBase64 } from '../../shared/aws/s3';
import { extraerDesdeImagen } from './ai.extractor';
import { aiMatcher } from './ai.matcher';
import { aiRepository } from './ai.repository';
import { acotarLlave } from '../transacciones/idempotencia';
import {
  ConfirmarIngestaDto,
  ExtraerIngestaDto,
  ResultadoConfirmacion,
  ResultadoExtraccion,
  ItemMatcheado,
} from './ai.types';

export const aiService = {
  async extraerIngesta(empresaId: string, dto: ExtraerIngestaDto): Promise<ResultadoExtraccion> {
    const { mimeType, base64 } = await leerObjetoComoBase64(env.AWS_S3_BUCKET, dto.s3Key);
    const modo = dto.modo ?? 'venta';
    const extraccion = await extraerDesdeImagen(mimeType, base64, modo);

    const items: ItemMatcheado[] = await Promise.all(
      extraccion.items.map(async (item) => {
        const coincidencias = await aiMatcher.buscarCoincidencias(empresaId, item.descripcion, 1);
        const mejor = coincidencias[0] ?? null;
        return {
          descripcion: item.descripcion,
          cantidad: item.cantidad,
          // Un precio 0 o ausente se trata como "no leído": la venta usará el precio del catálogo.
          precioUnitario: item.precioUnitario != null && item.precioUnitario > 0 ? item.precioUnitario : null,
          ...(modo === 'inventario' ? { costoUnitario: item.costoUnitario ?? null } : {}),
          precioCatalogo: mejor?.precioVenta ?? null,
          costoCatalogo: mejor?.costoUnitario ?? null,
          productoId: mejor?.productoId ?? null,
          nombreProducto: mejor?.nombre ?? null,
          sku: mejor?.sku ?? null,
          similitud: mejor?.similitud ?? null,
        };
      })
    );

    const ingesta = await aiRepository.createIngesta({
      empresaId,
      s3Key: dto.s3Key,
      estado: 'pendiente',
      fechaEvento: extraccion.fecha ?? null,
      items: { fecha: extraccion.fecha ?? null, items },
      // La clave S3 (recibos/<empresa>/<uuid>_<archivo>) supera los 64 caracteres de la columna.
      llaveIdempotencia: acotarLlave(dto.s3Key),
      createdAt: dto.fechaHora ? new Date(dto.fechaHora) : undefined,
    });

    logger.info('Ingesta de recibo extraída (pendiente de confirmación)', {
      empresaId,
      ingestaId: ingesta.id,
      totalItems: items.length,
      modo,
    });

    return {
      ingestaId: ingesta.id,
      estado: 'pendiente',
      fechaSugerida: extraccion.fecha ?? null,
      items,
    };
  },

  async confirmarIngesta(empresaId: string, ingestaId: string, dto: ConfirmarIngestaDto): Promise<ResultadoConfirmacion> {
    const resultado = await aiRepository.confirmar(empresaId, ingestaId, dto.fechaEvento, dto.items);

    logger.info('Ingesta confirmada', {
      empresaId,
      ingestaId,
      transaccionesCreadas: resultado.transaccionesCreadas,
      yaConfirmada: resultado.yaConfirmada,
    });

    return {
      ingestaId: resultado.ingesta.id,
      estado: 'confirmada',
      transaccionesCreadas: resultado.transaccionesCreadas,
      yaConfirmada: resultado.yaConfirmada,
    };
  },
};
