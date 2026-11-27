import { transaccionesRepository } from './transacciones.repository';
import { llaveItemBatch } from './idempotencia';
import {
  RegistrarVentaDto,
  RegistrarVentaBatchDto,
  RegistrarIngresoDto,
  RegistrarAjusteDto,
  RegistrarDevolucionDto,
  RegistrarVentaPerdidaDto,
  RegistrarVentaPerdidaBatchDto,
  RegistrarIngresoBatchDto,
  FiltroTransaccionesDto,
  EstadoPago,
} from './transacciones.types';
import { logger } from '../../shared/utils/logger';
import { NotFoundError } from '../../shared/errors/AppError';
import { buildPaginatedResult } from '../../shared/utils/pagination';
import { dssService } from '../dss/dss.service';
import { AlertaReabastecimiento } from '../dss/dss.types';

/**
 * Evaluación de ROP posterior a una salida de almacén (HU-21 / LIB-35).
 * Es de mejor esfuerzo: si la evaluación falla, la venta ya quedó confirmada y la
 * recomendación simplemente se omite sin romper la operación transaccional.
 */
async function evaluarAlertaPostSalida(empresaId: string, productoId: string): Promise<AlertaReabastecimiento | null> {
  try {
    return await dssService.evaluarPosicionInventario(empresaId, productoId);
  } catch (error) {
    logger.warn('Evaluación de ROP post-salida falló; se omite la recomendación', {
      empresaId,
      productoId,
      error,
    });
    return null;
  }
}

/** Igual que `evaluarAlertaPostSalida`, para todos los productos de una nota con una sola consulta. */
async function evaluarAlertasPostSalida(empresaId: string, productoIds: string[]): Promise<AlertaReabastecimiento[]> {
  try {
    return await dssService.evaluarPosicionesInventario(empresaId, productoIds);
  } catch (error) {
    logger.warn('Evaluación de ROP post-salida falló; se omiten las recomendaciones', {
      empresaId,
      productos: productoIds.length,
      error,
    });
    return [];
  }
}

/** Busca las transacciones ya registradas con las llaves derivadas de una llave de lote. */
async function previasDeLote(empresaId: string, llave: string | undefined, productoIds: string[]) {
  if (!llave) return [];
  const llaves = [...new Set(productoIds)].map((id) => llaveItemBatch(llave, id));
  return transaccionesRepository.findByIdempotenciaMany(empresaId, llaves);
}

export const transaccionesService = {
  async registrarVenta(empresaId: string, data: RegistrarVentaDto) {
    if (data.llaveIdempotencia) {
      const previas = await transaccionesRepository.findByIdempotencia(empresaId, data.llaveIdempotencia);
      if (previas.length > 0) {
        logger.info('Venta duplicada detectada por idempotencia, retornando registro existente', {
          empresaId,
          llaveIdempotencia: data.llaveIdempotencia,
          trxId: previas[0].id,
        });
        return {
          idempotente: true,
          transaccion: previas[0],
          mensaje: 'Transacción ya procesada previamente (Idempotencia)',
        };
      }
    }

    const resultado = await transaccionesRepository.registrarVenta(empresaId, data);
    logger.info('Venta registrada exitosamente', {
      empresaId,
      productoId: data.productoId,
      cantidad: data.cantidad,
      nuevoStock: resultado.nuevoStock,
      estadoPago: data.estadoPago || 'contado',
    });

    const alerta = await evaluarAlertaPostSalida(empresaId, data.productoId);

    return {
      idempotente: false,
      transaccion: resultado.transaccion,
      nuevoStock: resultado.nuevoStock,
      alerta,
      mensaje: 'Venta registrada exitosamente',
    };
  },

  async registrarVentaBatch(empresaId: string, data: RegistrarVentaBatchDto) {
    if (data.llaveIdempotencia) {
      // Cada ítem se guarda con su propia llave derivada de la de la nota (ver idempotencia.ts):
      // un reintento (p. ej. la cola offline) se detecta buscando las llaves derivadas, todas
      // en una sola consulta.
      const previas = await previasDeLote(empresaId, data.llaveIdempotencia, data.items.map((i) => i.productoId));
      if (previas.length > 0) {
        logger.info('Venta batch duplicada detectada por idempotencia', {
          empresaId,
          llaveIdempotencia: data.llaveIdempotencia,
        });
        return {
          idempotente: true,
          notaId: previas[0].notaId,
          transacciones: previas,
          mensaje: 'Nota de venta ya procesada previamente (Idempotencia)',
        };
      }
    }

    const resultado = await transaccionesRepository.registrarVentaBatch(empresaId, data);
    logger.info('Nota de venta batch registrada exitosamente', {
      empresaId,
      notaId: resultado.notaId,
      totalItems: data.items.length,
      estadoPago: data.estadoPago || 'contado',
    });

    const alertas = await evaluarAlertasPostSalida(empresaId, data.items.map((i) => i.productoId));

    return {
      idempotente: false,
      notaId: resultado.notaId,
      transacciones: resultado.transacciones,
      totalItems: resultado.transacciones.length,
      alertas,
      mensaje: 'Nota de venta registrada exitosamente',
    };
  },

  async registrarIngreso(empresaId: string, data: RegistrarIngresoDto) {
    if (data.llaveIdempotencia) {
      const previas = await transaccionesRepository.findByIdempotencia(empresaId, data.llaveIdempotencia);
      if (previas.length > 0) {
        logger.info('Ingreso duplicado detectado por idempotencia', {
          empresaId,
          llaveIdempotencia: data.llaveIdempotencia,
        });
        return {
          idempotente: true,
          transaccion: previas[0],
          mensaje: 'Ingreso ya procesado previamente (Idempotencia)',
        };
      }
    }

    const resultado = await transaccionesRepository.registrarIngreso(empresaId, data);
    logger.info('Ingreso de mercadería registrado exitosamente', {
      empresaId,
      productoId: data.productoId,
      cantidadIngresada: data.cantidad,
      esUnidadCompra: !!data.esUnidadCompra,
      nuevoStock: resultado.nuevoStock,
    });

    return {
      idempotente: false,
      transaccion: resultado.transaccion,
      nuevoStock: resultado.nuevoStock,
      mensaje: 'Ingreso de mercadería registrado exitosamente',
    };
  },

  async registrarAjuste(empresaId: string, data: RegistrarAjusteDto) {
    if (data.llaveIdempotencia) {
      const previas = await transaccionesRepository.findByIdempotencia(empresaId, data.llaveIdempotencia);
      if (previas.length > 0) {
        return {
          idempotente: true,
          transaccion: previas[0],
          mensaje: 'Ajuste ya procesado previamente (Idempotencia)',
        };
      }
    }

    const resultado = await transaccionesRepository.registrarAjuste(empresaId, data);
    logger.info('Ajuste de inventario registrado exitosamente', {
      empresaId,
      productoId: data.productoId,
      tipo: resultado.transaccion.tipo,
      motivo: data.motivo,
      nuevoStock: resultado.nuevoStock,
    });

    return {
      idempotente: false,
      transaccion: resultado.transaccion,
      nuevoStock: resultado.nuevoStock,
      mensaje: 'Ajuste de inventario registrado exitosamente',
    };
  },

  async registrarDevolucion(empresaId: string, data: RegistrarDevolucionDto) {
    if (data.llaveIdempotencia) {
      const previas = await transaccionesRepository.findByIdempotencia(empresaId, data.llaveIdempotencia);
      if (previas.length > 0) {
        return {
          idempotente: true,
          transaccion: previas[0],
          mensaje: 'Devolución ya procesada previamente (Idempotencia)',
        };
      }
    }

    const resultado = await transaccionesRepository.registrarDevolucion(empresaId, data);
    logger.info('Devolución registrada exitosamente', {
      empresaId,
      productoId: data.productoId,
      tipo: data.tipo,
      cantidad: data.cantidad,
      nuevoStock: resultado.nuevoStock,
    });

    return {
      idempotente: false,
      transaccion: resultado.transaccion,
      nuevoStock: resultado.nuevoStock,
      mensaje: 'Devolución registrada exitosamente',
    };
  },

  /**
   * Venta perdida por quiebre de stock (Plan de Simulación §4.2).
   * No descuenta stock; solo deja constancia del evento para el análisis de margen perdido.
   */
  async registrarVentaPerdida(empresaId: string, data: RegistrarVentaPerdidaDto) {
    if (data.llaveIdempotencia) {
      const previas = await transaccionesRepository.findByIdempotencia(empresaId, data.llaveIdempotencia);
      if (previas.length > 0) {
        logger.info('Venta perdida duplicada detectada por idempotencia', {
          empresaId,
          llaveIdempotencia: data.llaveIdempotencia,
        });
        return {
          idempotente: true,
          transaccion: previas[0],
          mensaje: 'Venta perdida ya procesada previamente (Idempotencia)',
        };
      }
    }

    const transaccion = await transaccionesRepository.registrarVentaPerdida(empresaId, data);
    logger.info('Venta perdida registrada (no descuenta stock)', {
      empresaId,
      productoId: data.productoId,
      cantidad: data.cantidad,
      motivo: transaccion.motivo,
    });

    return {
      idempotente: false,
      transaccion,
      mensaje: 'Venta perdida registrada exitosamente',
    };
  },

  /** Ventas perdidas de varios productos en una sola llamada (no descuenta stock). */
  async registrarVentaPerdidaBatch(empresaId: string, data: RegistrarVentaPerdidaBatchDto) {
    const previas = await previasDeLote(empresaId, data.llaveIdempotencia, data.items.map((i) => i.productoId));
    if (previas.length > 0) {
      logger.info('Ventas perdidas por lote duplicadas detectadas por idempotencia', {
        empresaId,
        llaveIdempotencia: data.llaveIdempotencia,
      });
      return {
        idempotente: true,
        transacciones: previas,
        mensaje: 'Ventas perdidas ya procesadas previamente (Idempotencia)',
      };
    }

    const creadas = await transaccionesRepository.registrarVentaPerdidaBatch(empresaId, data);
    logger.info('Ventas perdidas registradas por lote (no descuentan stock)', {
      empresaId,
      totalItems: creadas.length,
    });
    return {
      idempotente: false,
      transacciones: creadas,
      totalItems: creadas.length,
      mensaje: 'Ventas perdidas registradas exitosamente',
    };
  },

  /** Ingresos de mercadería de varios productos en una sola llamada. */
  async registrarIngresoBatch(empresaId: string, data: RegistrarIngresoBatchDto) {
    const previas = await previasDeLote(empresaId, data.llaveIdempotencia, data.items.map((i) => i.productoId));
    if (previas.length > 0) {
      logger.info('Ingresos por lote duplicados detectados por idempotencia', {
        empresaId,
        llaveIdempotencia: data.llaveIdempotencia,
      });
      return {
        idempotente: true,
        transacciones: previas,
        mensaje: 'Ingresos ya procesados previamente (Idempotencia)',
      };
    }

    const resultado = await transaccionesRepository.registrarIngresoBatch(empresaId, data);
    logger.info('Ingresos de mercadería registrados por lote', {
      empresaId,
      totalItems: resultado.transacciones.length,
    });
    return {
      idempotente: false,
      transacciones: resultado.transacciones,
      nuevosStocks: resultado.nuevosStocks,
      totalItems: resultado.transacciones.length,
      mensaje: 'Ingresos de mercadería registrados exitosamente',
    };
  },

  async actualizarEstadoPago(empresaId: string, id: string, estadoPago: EstadoPago) {
    const actualizada = await transaccionesRepository.actualizarEstadoPago(empresaId, id, estadoPago);
    if (!actualizada) {
      throw new NotFoundError('TRANSACCION_NO_ENCONTRADA', `La transacción '${id}' no existe`);
    }
    logger.info('Estado de pago actualizado para transacción', { empresaId, id, estadoPago });
    return actualizada;
  },

  async actualizarEstadoPagoPorNota(empresaId: string, notaId: string, estadoPago: EstadoPago) {
    const actualizadas = await transaccionesRepository.actualizarEstadoPagoPorNota(empresaId, notaId, estadoPago);
    if (actualizadas.length === 0) {
      throw new NotFoundError('NOTA_NO_ENCONTRADA', `No existen transacciones para la nota de venta '${notaId}'`);
    }
    logger.info('Estado de pago actualizado para nota de venta', {
      empresaId,
      notaId,
      afectadas: actualizadas.length,
      estadoPago,
    });
    return { notaId, estadoPago, afectadas: actualizadas.length };
  },

  async listar(empresaId: string, filtros: FiltroTransaccionesDto) {
    const page = filtros.page || 1;
    const limit = filtros.limit || 20;
    const offset = (page - 1) * limit;

    const { items, total } = await transaccionesRepository.findList(empresaId, filtros);
    return buildPaginatedResult(items, total, { page, limit, offset });
  },

  async obtenerPorNota(empresaId: string, notaId: string) {
    const items = await transaccionesRepository.findByNotaId(empresaId, notaId);
    if (items.length === 0) {
      throw new NotFoundError('NOTA_NO_ENCONTRADA', `No se encontraron transacciones para la nota '${notaId}'`);
    }
    return { notaId, items, totalItems: items.length };
  },
};
