import { describe, it, expect, vi, beforeEach } from 'vitest';
import crypto from 'crypto';
import { transaccionesService } from './transacciones.service';
import { transaccionesRepository } from './transacciones.repository';
import { dssService } from '../dss/dss.service';
import { NotFoundError } from '../../shared/errors/AppError';
import {
  registrarVentaSchema,
  registrarVentaBatchSchema,
  registrarIngresoSchema,
  registrarAjusteSchema,
  registrarDevolucionSchema,
  registrarVentaPerdidaSchema,
  registrarVentaPerdidaBatchSchema,
  registrarIngresoBatchSchema,
} from './transacciones.schema';

describe('Transacciones Service & Schema Unit Tests (Sprint 2 / LIB-3)', () => {
  const empresaId = crypto.randomUUID();
  const productoId = crypto.randomUUID();
  const notaId = crypto.randomUUID();

  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(dssService, 'evaluarPosicionInventario').mockResolvedValue(null);
    vi.spyOn(dssService, 'evaluarPosicionesInventario').mockResolvedValue([]);
  });

  describe('Validación de Esquemas Zod', () => {
    it('debe rechazar venta con cantidad negativa o cero', () => {
      const res = registrarVentaSchema.safeParse({
        productoId,
        cantidad: -5,
      });
      expect(res.success).toBe(false);
    });

    it('debe rechazar venta con productoId inválido', () => {
      const res = registrarVentaSchema.safeParse({
        productoId: 'no-uuid',
        cantidad: 5,
      });
      expect(res.success).toBe(false);
    });

    it('debe validar exitosamente venta batch multilínea (CB-03)', () => {
      const res = registrarVentaBatchSchema.safeParse({
        notaId,
        items: [
          { productoId, cantidad: 2 },
          { productoId: crypto.randomUUID(), cantidad: 10 },
        ],
        estadoPago: 'credito_pendiente',
      });
      expect(res.success).toBe(true);
      if (res.success) {
        expect(res.data.items.length).toBe(2);
        expect(res.data.estadoPago).toBe('credito_pendiente');
      }
    });

    it('debe rechazar venta batch con arreglo vacío de items', () => {
      const res = registrarVentaBatchSchema.safeParse({
        items: [],
      });
      expect(res.success).toBe(false);
    });

    it('debe rechazar ajuste si no incluye conteoFisico ni cantidad (CB-06)', () => {
      const res = registrarAjusteSchema.safeParse({
        productoId,
        motivo: 'Ajuste general',
      });
      expect(res.success).toBe(false);
    });

    it('debe validar devolución de cliente con notaId opcional (CB-05)', () => {
      const res = registrarDevolucionSchema.safeParse({
        productoId,
        tipo: 'devolucion_cliente',
        cantidad: 3,
        notaId,
        motivo: 'Cliente devolvió sobrante de obra',
      });
      expect(res.success).toBe(true);
    });

    it('debe validar exitosamente ingreso de mercadería con unidad de compra (CB-04)', () => {
      const res = registrarIngresoSchema.safeParse({
        productoId,
        cantidad: 10,
        esUnidadCompra: true,
      });
      expect(res.success).toBe(true);
    });

    it('debe rechazar venta perdida con cantidad no positiva', () => {
      const res = registrarVentaPerdidaSchema.safeParse({
        productoId,
        cantidad: 0,
      });
      expect(res.success).toBe(false);
    });

    it('debe validar venta perdida con datos mínimos', () => {
      const res = registrarVentaPerdidaSchema.safeParse({
        productoId,
        cantidad: 4,
        motivo: 'Quiebre de stock',
      });
      expect(res.success).toBe(true);
    });
  });

  describe('Ventas e Idempotencia (HU-11, CB-01, CB-07)', () => {
    it('debe registrar una venta simple descontando stock', async () => {
      vi.spyOn(transaccionesRepository, 'findByIdempotencia').mockResolvedValue([]);
      vi.spyOn(transaccionesRepository, 'registrarVenta').mockResolvedValue({
        transaccion: {
          id: 'trx-1',
          empresaId,
          productoId,
          notaId: null,
          tipo: 'venta',
          cantidad: '5.00',
          costoUnitarioHistorico: '10.00',
          precioVentaHistorico: '15.00',
          motivo: null,
          estadoPago: 'contado',
          llaveIdempotencia: 'idemp-123',
          fechaEvento: '2026-10-12',
          fechaRegistro: new Date(),
        },
        nuevoStock: 45,
      });

      const res = await transaccionesService.registrarVenta(empresaId, {
        productoId,
        cantidad: 5,
        llaveIdempotencia: 'idemp-123',
      });

      expect(res.idempotente).toBe(false);
      expect(res.nuevoStock).toBe(45);
      expect(res.transaccion.id).toBe('trx-1');
      expect(transaccionesRepository.registrarVenta).toHaveBeenCalledTimes(1);
    });

    it('debe retornar transacción existente sin alterar stock si se repite la llave de idempotencia', async () => {
      const trxExistente = {
        id: 'trx-previa-1',
        empresaId,
        productoId,
        notaId: null,
        tipo: 'venta',
        cantidad: '5.00',
        costoUnitarioHistorico: '10.00',
        precioVentaHistorico: '15.00',
        motivo: null,
        estadoPago: 'contado',
        llaveIdempotencia: 'idemp-repetida',
        fechaEvento: '2026-10-12',
        fechaRegistro: new Date(),
      };

      vi.spyOn(transaccionesRepository, 'findByIdempotencia').mockResolvedValue([trxExistente]);
      vi.spyOn(transaccionesRepository, 'registrarVenta');

      const res = await transaccionesService.registrarVenta(empresaId, {
        productoId,
        cantidad: 5,
        llaveIdempotencia: 'idemp-repetida',
      });

      expect(res.idempotente).toBe(true);
      expect(res.transaccion.id).toBe('trx-previa-1');
      expect(transaccionesRepository.registrarVenta).not.toHaveBeenCalled();
    });

    it('debe registrar venta batch con nota_id atómico (CB-03)', async () => {
      vi.spyOn(transaccionesRepository, 'findByIdempotencia').mockResolvedValue([]);
      vi.spyOn(transaccionesRepository, 'registrarVentaBatch').mockResolvedValue({
        notaId,
        transacciones: [
          {
            id: 'trx-batch-1',
            empresaId,
            productoId,
            notaId,
            tipo: 'venta',
            cantidad: '2.00',
            costoUnitarioHistorico: '10.00',
            precioVentaHistorico: '15.00',
            motivo: null,
            estadoPago: 'contado',
            llaveIdempotencia: null,
            fechaEvento: '2026-10-12',
            fechaRegistro: new Date(),
          },
        ],
      });

      const res = await transaccionesService.registrarVentaBatch(empresaId, {
        notaId,
        items: [{ productoId, cantidad: 2 }],
      });

      expect(res.idempotente).toBe(false);
      expect(res.notaId).toBe(notaId);
      expect(res.transacciones.length).toBe(1);
    });
  });

  describe('Evaluación de ROP tras salida de almacén (HU-21 / LIB-35)', () => {
    it('adjunta la alerta de reabastecimiento a la respuesta de la venta cuando aplica', async () => {
      vi.spyOn(transaccionesRepository, 'findByIdempotencia').mockResolvedValue([]);
      vi.spyOn(transaccionesRepository, 'registrarVenta').mockResolvedValue({
        transaccion: {
          id: 'trx-trigger-1',
          empresaId,
          productoId,
          notaId: null,
          tipo: 'venta',
          cantidad: '5.00',
          costoUnitarioHistorico: '10.00',
          precioVentaHistorico: '15.00',
          motivo: null,
          estadoPago: 'contado',
          llaveIdempotencia: null,
          fechaEvento: '2026-10-12',
          fechaRegistro: new Date(),
        },
        nuevoStock: 45,
      });

      const alerta = {
        productoId,
        sku: null,
        nombre: 'Producto Alerta',
        categoriaAbc: 'A' as const,
        stockActual: 45,
        enTransito: 0,
        posicionInventario: 45,
        ropCalculado: 70,
        stockSeguridad: 20.7,
        eoqSugerido: 230,
        deficit: 25,
      };
      vi.spyOn(dssService, 'evaluarPosicionInventario').mockResolvedValue(alerta);

      const res = await transaccionesService.registrarVenta(empresaId, {
        productoId,
        cantidad: 5,
      });

      expect(res.alerta).toEqual(alerta);
      expect(dssService.evaluarPosicionInventario).toHaveBeenCalledWith(empresaId, productoId);
    });
  });

  describe('Ingreso de Mercadería y Conversión de Empaques (HU-12, CB-04)', () => {
    it('debe procesar ingreso y retornar nuevo stock actualizado', async () => {
      vi.spyOn(transaccionesRepository, 'findByIdempotencia').mockResolvedValue([]);
      vi.spyOn(transaccionesRepository, 'registrarIngreso').mockResolvedValue({
        transaccion: {
          id: 'trx-ingreso-1',
          empresaId,
          productoId,
          notaId: null,
          tipo: 'ingreso',
          cantidad: '5000.00',
          costoUnitarioHistorico: '0.50',
          precioVentaHistorico: null,
          motivo: 'Ingreso mayorista: 5 cajas x 1000',
          estadoPago: 'contado',
          llaveIdempotencia: null,
          fechaEvento: '2026-10-12',
          fechaRegistro: new Date(),
        },
        nuevoStock: 5000,
      });

      const res = await transaccionesService.registrarIngreso(empresaId, {
        productoId,
        cantidad: 5,
        esUnidadCompra: true,
      });

      expect(res.idempotente).toBe(false);
      expect(res.nuevoStock).toBe(5000);
      expect(res.transaccion.tipo).toBe('ingreso');
    });
  });

  describe('Ajustes, Mermas y Arqueo Físico (HU-13, CB-06)', () => {
    it('debe registrar un ajuste por conteo físico exitosamente', async () => {
      vi.spyOn(transaccionesRepository, 'findByIdempotencia').mockResolvedValue([]);
      vi.spyOn(transaccionesRepository, 'registrarAjuste').mockResolvedValue({
        transaccion: {
          id: 'trx-ajuste-1',
          empresaId,
          productoId,
          notaId: null,
          tipo: 'merma',
          cantidad: '3.00',
          costoUnitarioHistorico: '10.00',
          precioVentaHistorico: null,
          motivo: 'Diferencia en arqueo físico',
          estadoPago: 'contado',
          llaveIdempotencia: null,
          fechaEvento: '2026-10-12',
          fechaRegistro: new Date(),
        },
        nuevoStock: 14,
      });

      const res = await transaccionesService.registrarAjuste(empresaId, {
        productoId,
        conteoFisico: 14,
        motivo: 'Diferencia en arqueo físico',
      });

      expect(res.idempotente).toBe(false);
      expect(res.nuevoStock).toBe(14);
      expect(res.transaccion.tipo).toBe('merma');
    });
  });

  describe('Devoluciones (CB-05)', () => {
    it('debe registrar devolución de cliente restituyendo stock', async () => {
      vi.spyOn(transaccionesRepository, 'findByIdempotencia').mockResolvedValue([]);
      vi.spyOn(transaccionesRepository, 'registrarDevolucion').mockResolvedValue({
        transaccion: {
          id: 'trx-dev-1',
          empresaId,
          productoId,
          notaId,
          tipo: 'devolucion_cliente',
          cantidad: '2.00',
          costoUnitarioHistorico: '10.00',
          precioVentaHistorico: null,
          motivo: 'Devolución de mercadería sin usar',
          estadoPago: 'contado',
          llaveIdempotencia: null,
          fechaEvento: '2026-10-12',
          fechaRegistro: new Date(),
        },
        nuevoStock: 12,
      });

      const res = await transaccionesService.registrarDevolucion(empresaId, {
        productoId,
        tipo: 'devolucion_cliente',
        cantidad: 2,
        notaId,
        motivo: 'Devolución de mercadería sin usar',
      });

      expect(res.idempotente).toBe(false);
      expect(res.nuevoStock).toBe(12);
      expect(res.transaccion.tipo).toBe('devolucion_cliente');
    });
  });

  describe('Venta perdida por quiebre (Plan de Simulación §4.2)', () => {
    it('registra la venta perdida sin descontar stock', async () => {
      vi.spyOn(transaccionesRepository, 'findByIdempotencia').mockResolvedValue([]);
      const registrar = vi.spyOn(transaccionesRepository, 'registrarVentaPerdida').mockResolvedValue({
        id: 'trx-perdida-1',
        empresaId,
        productoId,
        notaId: null,
        tipo: 'venta_perdida',
        cantidad: '4.00',
        costoUnitarioHistorico: '10.00',
        precioVentaHistorico: '25.00',
        motivo: 'Quiebre de stock',
        estadoPago: 'contado',
        llaveIdempotencia: null,
        fechaEvento: '2026-10-12',
        fechaRegistro: new Date(),
      });

      const res = await transaccionesService.registrarVentaPerdida(empresaId, {
        productoId,
        cantidad: 4,
      });

      expect(res.idempotente).toBe(false);
      expect(res.transaccion.tipo).toBe('venta_perdida');
      expect(registrar).toHaveBeenCalledTimes(1);
    });

    it('no duplica la venta perdida si se repite la llave de idempotencia', async () => {
      const existente = {
        id: 'trx-perdida-previa',
        empresaId,
        productoId,
        notaId: null,
        tipo: 'venta_perdida',
        cantidad: '4.00',
        costoUnitarioHistorico: '10.00',
        precioVentaHistorico: '25.00',
        motivo: 'Quiebre de stock',
        estadoPago: 'contado',
        llaveIdempotencia: 'perd-repetida',
        fechaEvento: '2026-10-12',
        fechaRegistro: new Date(),
      };

      vi.spyOn(transaccionesRepository, 'findByIdempotencia').mockResolvedValue([existente]);
      const registrar = vi.spyOn(transaccionesRepository, 'registrarVentaPerdida');

      const res = await transaccionesService.registrarVentaPerdida(empresaId, {
        productoId,
        cantidad: 4,
        llaveIdempotencia: 'perd-repetida',
      });

      expect(res.idempotente).toBe(true);
      expect(res.transaccion.id).toBe('trx-perdida-previa');
      expect(registrar).not.toHaveBeenCalled();
    });
  });

  describe('Estado de Pago ("Al Fiado" / CB-07)', () => {
    it('debe actualizar el estado de pago de una transacción a credito_pagado', async () => {
      vi.spyOn(transaccionesRepository, 'actualizarEstadoPago').mockResolvedValue({
        id: 'trx-1',
        empresaId,
        productoId,
        notaId: null,
        tipo: 'venta',
        cantidad: '5.00',
        costoUnitarioHistorico: '10.00',
        precioVentaHistorico: '15.00',
        motivo: null,
        estadoPago: 'credito_pagado',
        llaveIdempotencia: null,
        fechaEvento: '2026-10-12',
        fechaRegistro: new Date(),
      });

      const res = await transaccionesService.actualizarEstadoPago(empresaId, 'trx-1', 'credito_pagado');
      expect(res.estadoPago).toBe('credito_pagado');
    });

    it('debe lanzar NotFoundError si la transacción a actualizar no existe', async () => {
      vi.spyOn(transaccionesRepository, 'actualizarEstadoPago').mockResolvedValue(null);

      await expect(
        transaccionesService.actualizarEstadoPago(empresaId, 'trx-inexistente', 'credito_pagado')
      ).rejects.toThrow(NotFoundError);
    });
  });
});

describe('Lotes por día: una consulta por lote en lugar de una por producto', () => {
  const empresaId = crypto.randomUUID();
  const p1 = crypto.randomUUID();
  const p2 = crypto.randomUUID();
  const fila = (productoId: string, tipo: string) => ({
    id: crypto.randomUUID(),
    empresaId,
    productoId,
    notaId: null,
    tipo,
    cantidad: '3.00',
    costoUnitarioHistorico: '10.00',
    precioVentaHistorico: '15.00',
    motivo: null,
    estadoPago: 'contado',
    llaveIdempotencia: 'x',
    fechaEvento: '2026-10-12',
    fechaRegistro: new Date(),
  });

  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(dssService, 'evaluarPosicionesInventario').mockResolvedValue([]);
  });

  it('valida el esquema de ventas perdidas por lote', () => {
    expect(registrarVentaPerdidaBatchSchema.safeParse({ items: [] }).success).toBe(false);
    expect(registrarVentaPerdidaBatchSchema.safeParse({ items: [{ productoId: p1, cantidad: 2 }] }).success).toBe(true);
    expect(registrarIngresoBatchSchema.safeParse({ items: [{ productoId: p1, cantidad: -1 }] }).success).toBe(false);
  });

  it('la venta por lote consulta la idempotencia y las alertas una sola vez', async () => {
    const many = vi.spyOn(transaccionesRepository, 'findByIdempotenciaMany').mockResolvedValue([]);
    const single = vi.spyOn(transaccionesRepository, 'findByIdempotencia');
    vi.spyOn(transaccionesRepository, 'registrarVentaBatch').mockResolvedValue({
      notaId: crypto.randomUUID(),
      transacciones: [fila(p1, 'venta'), fila(p2, 'venta')],
    });

    await transaccionesService.registrarVentaBatch(empresaId, {
      items: [{ productoId: p1, cantidad: 1 }, { productoId: p2, cantidad: 1 }],
      llaveIdempotencia: 'nota-1',
    });

    expect(many).toHaveBeenCalledTimes(1);
    expect(many.mock.calls[0][1]).toHaveLength(2);
    expect(single).not.toHaveBeenCalled();
    expect(dssService.evaluarPosicionesInventario).toHaveBeenCalledTimes(1);
  });

  it('repetir la llave de un lote de ventas perdidas no vuelve a registrar', async () => {
    vi.spyOn(transaccionesRepository, 'findByIdempotenciaMany').mockResolvedValue([fila(p1, 'venta_perdida')]);
    const registrar = vi.spyOn(transaccionesRepository, 'registrarVentaPerdidaBatch');

    const res = await transaccionesService.registrarVentaPerdidaBatch(empresaId, {
      items: [{ productoId: p1, cantidad: 3 }],
      llaveIdempotencia: 'perd-1',
    });

    expect(res.idempotente).toBe(true);
    expect(registrar).not.toHaveBeenCalled();
  });

  it('registra ingresos por lote y devuelve los nuevos stocks', async () => {
    vi.spyOn(transaccionesRepository, 'findByIdempotenciaMany').mockResolvedValue([]);
    vi.spyOn(transaccionesRepository, 'registrarIngresoBatch').mockResolvedValue({
      transacciones: [fila(p1, 'ingreso'), fila(p2, 'ingreso')],
      nuevosStocks: { [p1]: 10, [p2]: 20 },
    });

    const res = await transaccionesService.registrarIngresoBatch(empresaId, {
      items: [{ productoId: p1, cantidad: 5 }, { productoId: p2, cantidad: 8 }],
      llaveIdempotencia: 'ing-1',
    });

    expect(res.idempotente).toBe(false);
    expect(res.totalItems).toBe(2);
    expect(res.nuevosStocks).toEqual({ [p1]: 10, [p2]: 20 });
  });
});
