import { db } from '../../db/client';
import { empresas, productos, transacciones, parametrosCalculo, productoProveedores, ordenesCompra, proveedores } from '../../db/schema';
import { and, eq, isNull, sql, asc, inArray } from 'drizzle-orm';
import { estimarIndiceDispersion } from '../../engine/dispersionService';
import { CategoriaAbc } from '../../engine/abcService';
import { FaseArranque } from '../../engine/coldStartService';
import { PoliticaInventario } from '../../engine/periodicService';
import { PosicionProductoConsolidacion } from '../../engine/consolidacion';
import { TOPE_CAPITAL_PEDIDO_DEFAULT } from '../../engine/eoqService';
import { clock } from '../../shared/utils/clock';
import { NotFoundError } from '../../shared/errors/AppError';

export interface DemandaProducto {
  productoId: string;
  costoUnitario: number;
  demandaNeta: number;
  diasConVenta: number;
  diasHistorial: number;
}

export interface FilaClasificacion {
  productoId: string;
  categoria: CategoriaAbc;
  demandaAnual: number;
  demandaPromedioDiaria: number;
  valorConsumoAnual: number;
  porcentajeValor: number;
  porcentajeAcumulado: number;
  diasHistorial: number;
  diasConVenta: number;
}

export interface ParametroVigente {
  productoId: string;
  categoriaAbc: CategoriaAbc | null;
  jobId: string | null;
  valorConsumoAnual: number | null;
  porcentajeValor: number | null;
  porcentajeAcumulado: number | null;
  fechaCalculo: Date;
  sku: string | null;
  nombre: string;
}

export interface FilaLogistica {
  productoId: string;
  categoriaAbc: CategoriaAbc | null;
  demandaPromedioDiaria: number | null;
  demandaAnual: number | null;
  costoUnitario: number;
  costoPedido: number;
  tasaMantenimientoAnual: number;
  leadTimeDias: number;
  leadTimeMaxDias: number | null;
  intervaloPedidoDias: number | null;
  loteMinimo: number;
  costoPedidoProveedor: number | null;
}

export interface FilaPosicionInventario {
  productoId: string;
  categoriaAbc: CategoriaAbc | null;
  ropCalculado: number | null;
  eoqCalculado: number | null;
  stockSeguridadCalculado: number | null;
  stockActual: number;
  enTransito: number;
  sku: string | null;
  nombre: string;
}

export interface FilaEoqRopCalculada {
  productoId: string;
  eoq: number;
  rop: number | null;
  ss: number | null;
}

export interface FilaSistema {
  productoId: string;
  categoriaAbc: CategoriaAbc | null;
  politica: PoliticaInventario;
  faseArranque: FaseArranque;
  demandaPromedioDiaria: number | null;
  demandaAnual: number | null;
  leadTimeDias: number;
  leadTimeMaxDias: number | null;
  intervaloPedidoDias: number | null;
  eoqCalculado: number | null;
  ropCalculado: number | null;
  stockSeguridadCalculado: number | null;
  intervaloRevisionDias: number | null;
  nivelObjetivoT: number | null;
  diasHistorial: number;
  diasConVenta: number;
  stockMinimoManual: number | null;
  stockMaximoManual: number | null;
  stockActual: number;
  sku: string | null;
  nombre: string;
}

export interface FilaAsignacionSistema {
  productoId: string;
  politica: PoliticaInventario;
  faseArranque: FaseArranque;
  intervaloRevisionDias: number | null;
  nivelObjetivoT: number | null;
  ropCalculado: number | null;
  stockSeguridadCalculado: number | null;
}

export interface DatosExplicacion {
  productoId: string;
  sku: string | null;
  nombre: string;
  categoriaAbc: CategoriaAbc | null;
  stockActual: number;
  ropCalculado: number | null;
  eoqCalculado: number | null;
  demandaPromedioDiaria: number | null;
}

export const dssRepository = {
  async listarEmpresas(): Promise<string[]> {
    const rows = await db.select({ id: empresas.id }).from(empresas);
    return rows.map((r) => r.id);
  },

  /**
   * Tope de capital de trabajo por pedido configurado para la empresa (Plan de Simulación §4.3).
   * Un valor 0 (o menor) desactiva la restricción de capital.
   */
  async obtenerTopeCapitalPedido(empresaId: string): Promise<number> {
    const rows = await db
      .select({ tope: empresas.topeCapitalPedido })
      .from(empresas)
      .where(eq(empresas.id, empresaId))
      .limit(1);

    const valor = rows[0]?.tope;
    return valor != null ? Number(valor) : TOPE_CAPITAL_PEDIDO_DEFAULT;
  },

  async actualizarTopeCapitalPedido(empresaId: string, topeCapitalPedido: number): Promise<number> {
    const [row] = await db
      .update(empresas)
      .set({ topeCapitalPedido: String(topeCapitalPedido), updatedAt: clock.now() })
      .where(eq(empresas.id, empresaId))
      .returning({ topeCapitalPedido: empresas.topeCapitalPedido });

    if (!row) {
      throw new NotFoundError('EMPRESA_NO_ENCONTRADA', `La empresa '${empresaId}' no existe`);
    }
    return Number(row.topeCapitalPedido);
  },

  async obtenerVentana(empresaId: string): Promise<number | null> {
    const rows = await db
      .select({
        min: sql<string>`min(${transacciones.fechaEvento})::text`,
        max: sql<string>`max(${transacciones.fechaEvento})::text`,
      })
      .from(transacciones)
      .where(eq(transacciones.empresaId, empresaId));

    const min = rows[0]?.min;
    const max = rows[0]?.max;
    if (!min || !max) return null;

    const inicio = new Date(min).getTime();
    const fin = new Date(max).getTime();
    return Math.max(1, Math.round((fin - inicio) / 86400000) + 1);
  },

  /**
   * Índice de dispersión (Var/Media) de la demanda diaria por producto, estimado con las ventas
   * netas reales de la empresa sobre los días en que el negocio operó (un día abierto sin venta del
   * producto cuenta como 0). Devuelve solo los productos con historial suficiente; el resto usa el
   * valor por defecto del motor.
   */
  async obtenerIndicesDispersion(empresaId: string): Promise<Map<string, number>> {
    // Se mide sobre los días en que el negocio operó (hubo alguna venta): los domingos y feriados
    // cerrados no son demanda nula del producto y, contados como ceros, inflan la dispersión.
    const [abiertos] = await db
      .select({ dias: sql<number>`COUNT(DISTINCT ${transacciones.fechaEvento})::int` })
      .from(transacciones)
      .where(and(eq(transacciones.empresaId, empresaId), eq(transacciones.tipo, 'venta')));
    const dias = abiertos ? Number(abiertos.dias) : 0;
    const resultado = new Map<string, number>();
    if (dias === 0) return resultado;

    const diario = db
      .select({
        productoId: transacciones.productoId,
        fecha: transacciones.fechaEvento,
        neta: sql<string>`SUM(CASE WHEN ${transacciones.tipo} = 'venta' THEN ${transacciones.cantidad} ELSE -${transacciones.cantidad} END)`.as('neta'),
      })
      .from(transacciones)
      .where(
        and(eq(transacciones.empresaId, empresaId), inArray(transacciones.tipo, ['venta', 'devolucion_cliente']))
      )
      .groupBy(transacciones.productoId, transacciones.fechaEvento)
      .as('diario');

    const rows = await db
      .select({
        productoId: diario.productoId,
        suma: sql<string>`SUM(GREATEST(${diario.neta}, 0))`,
        sumaCuadrados: sql<string>`SUM(GREATEST(${diario.neta}, 0) * GREATEST(${diario.neta}, 0))`,
      })
      .from(diario)
      .groupBy(diario.productoId);

    for (const r of rows) {
      const id = estimarIndiceDispersion({
        sumaVentas: Number(r.suma),
        sumaCuadrados: Number(r.sumaCuadrados),
        diasVentana: dias,
      });
      if (id != null) resultado.set(r.productoId, id);
    }
    return resultado;
  },

  async obtenerDemanda(empresaId: string): Promise<DemandaProducto[]> {
    const rows = await db
      .select({
        productoId: productos.id,
        costoUnitario: productos.costoUnitario,
        demandaNeta: sql<string>`COALESCE(SUM(CASE WHEN ${transacciones.tipo} = 'venta' THEN ${transacciones.cantidad} ELSE 0 END), 0)
          - COALESCE(SUM(CASE WHEN ${transacciones.tipo} = 'devolucion_cliente' THEN ${transacciones.cantidad} ELSE 0 END), 0)`,
        diasConVenta: sql<number>`COUNT(DISTINCT CASE WHEN ${transacciones.tipo} = 'venta' THEN ${transacciones.fechaEvento} END)::int`,
        diasHistorial: sql<number>`COALESCE((MAX(${transacciones.fechaEvento}) - MIN(${transacciones.fechaEvento})) + 1, 0)::int`,
      })
      .from(productos)
      .leftJoin(
        transacciones,
        and(
          eq(transacciones.productoId, productos.id),
          eq(transacciones.empresaId, productos.empresaId)
        )
      )
      .where(and(eq(productos.empresaId, empresaId), isNull(productos.deletedAt)))
      .groupBy(productos.id, productos.costoUnitario);

    return rows.map((r) => ({
      productoId: r.productoId,
      costoUnitario: Number(r.costoUnitario),
      demandaNeta: Number(r.demandaNeta),
      diasConVenta: Number(r.diasConVenta),
      diasHistorial: Number(r.diasHistorial),
    }));
  },

  async invalidarVigentes(empresaId: string): Promise<void> {
    await db
      .update(parametrosCalculo)
      .set({ esVigente: false })
      .where(eq(parametrosCalculo.empresaId, empresaId));
  },

  async insertarClasificacion(empresaId: string, jobId: string, filas: FilaClasificacion[]): Promise<void> {
    if (filas.length === 0) return;

    await db.insert(parametrosCalculo).values(
      filas.map((f) => ({
        empresaId,
        productoId: f.productoId,
        jobId,
        categoriaAbc: f.categoria,
        demandaPromedioDiaria: String(f.demandaPromedioDiaria),
        demandaAnual: String(f.demandaAnual),
        valorConsumoAnual: String(f.valorConsumoAnual),
        porcentajeValor: String(f.porcentajeValor),
        porcentajeAcumulado: String(f.porcentajeAcumulado),
        diasHistorial: f.diasHistorial,
        diasConVenta: f.diasConVenta,
        esVigente: true,
      }))
    );
  },

  async obtenerVigentes(empresaId: string): Promise<ParametroVigente[]> {
    const rows = await db
      .select({
        productoId: parametrosCalculo.productoId,
        categoriaAbc: parametrosCalculo.categoriaAbc,
        jobId: parametrosCalculo.jobId,
        valorConsumoAnual: parametrosCalculo.valorConsumoAnual,
        porcentajeValor: parametrosCalculo.porcentajeValor,
        porcentajeAcumulado: parametrosCalculo.porcentajeAcumulado,
        fechaCalculo: parametrosCalculo.fechaCalculo,
        sku: productos.sku,
        nombre: productos.nombre,
      })
      .from(parametrosCalculo)
      .innerJoin(productos, eq(parametrosCalculo.productoId, productos.id))
      .where(and(eq(parametrosCalculo.empresaId, empresaId), eq(parametrosCalculo.esVigente, true)))
      .orderBy(asc(parametrosCalculo.porcentajeAcumulado));

    return rows.map((r) => ({
      productoId: r.productoId,
      categoriaAbc: (r.categoriaAbc as CategoriaAbc | null) ?? null,
      jobId: r.jobId,
      valorConsumoAnual: r.valorConsumoAnual != null ? Number(r.valorConsumoAnual) : null,
      porcentajeValor: r.porcentajeValor != null ? Number(r.porcentajeValor) : null,
      porcentajeAcumulado: r.porcentajeAcumulado != null ? Number(r.porcentajeAcumulado) : null,
      fechaCalculo: r.fechaCalculo,
      sku: r.sku,
      nombre: r.nombre,
    }));
  },

  async obtenerParametrosLogisticos(empresaId: string): Promise<FilaLogistica[]> {
    const rows = await db
      .select({
        productoId: parametrosCalculo.productoId,
        categoriaAbc: parametrosCalculo.categoriaAbc,
        demandaPromedioDiaria: parametrosCalculo.demandaPromedioDiaria,
        demandaAnual: parametrosCalculo.demandaAnual,
        costoUnitario: productos.costoUnitario,
        costoPedido: productos.costoPedido,
        tasaMantenimientoAnual: productos.tasaMantenimientoAnual,
        leadTimeDias: sql<number>`COALESCE(MAX(${productoProveedores.leadTimeDias}), 3)::int`,
        leadTimeMaxDias: sql<number | null>`MAX(${productoProveedores.leadTimeMaxDias})::int`,
        intervaloPedidoDias: sql<number | null>`MAX(${productoProveedores.intervaloPedidoDias})::int`,
        loteMinimo: sql<string>`COALESCE(MAX(${productoProveedores.loteMinimo}), 1)::numeric`,
        costoPedidoProveedor: sql<string | null>`MAX(${productoProveedores.costoPedido})::numeric`,
      })
      .from(parametrosCalculo)
      .innerJoin(productos, eq(parametrosCalculo.productoId, productos.id))
      .leftJoin(
        productoProveedores,
        and(
          eq(productoProveedores.productoId, productos.id),
          eq(productoProveedores.empresaId, productos.empresaId),
          eq(productoProveedores.esPrincipal, true)
        )
      )
      .where(and(eq(parametrosCalculo.empresaId, empresaId), eq(parametrosCalculo.esVigente, true)))
      .groupBy(
        parametrosCalculo.productoId,
        parametrosCalculo.categoriaAbc,
        parametrosCalculo.demandaPromedioDiaria,
        parametrosCalculo.demandaAnual,
        productos.costoUnitario,
        productos.costoPedido,
        productos.tasaMantenimientoAnual
      );

    return rows.map((r) => ({
      productoId: r.productoId,
      categoriaAbc: (r.categoriaAbc as CategoriaAbc | null) ?? null,
      demandaPromedioDiaria: r.demandaPromedioDiaria != null ? Number(r.demandaPromedioDiaria) : null,
      demandaAnual: r.demandaAnual != null ? Number(r.demandaAnual) : null,
      costoUnitario: Number(r.costoUnitario),
      costoPedido: Number(r.costoPedido),
      tasaMantenimientoAnual: Number(r.tasaMantenimientoAnual),
      leadTimeDias: Number(r.leadTimeDias),
      leadTimeMaxDias: r.leadTimeMaxDias != null ? Number(r.leadTimeMaxDias) : null,
      intervaloPedidoDias: r.intervaloPedidoDias != null ? Number(r.intervaloPedidoDias) : null,
      loteMinimo: Number(r.loteMinimo),
      costoPedidoProveedor: r.costoPedidoProveedor != null ? Number(r.costoPedidoProveedor) : null,
    }));
  },

  /**
   * Persiste EOQ/ROP/SS de todos los productos en **una sola sentencia** (`UPDATE ... FROM
   * (VALUES ...)`) en lugar de un UPDATE por producto. Elimina el bucle de ~N round-trips
   * contra Neon por recálculo (clave para la simulación de 455 días — Plan §10).
   */
  async actualizarEoqRop(empresaId: string, jobId: string, filas: FilaEoqRopCalculada[]): Promise<void> {
    if (filas.length === 0) return;

    const valores = sql.join(
      filas.map(
        (f) =>
          sql`(${f.productoId}::uuid, ${String(f.eoq)}::numeric, ${
            f.rop != null ? String(f.rop) : null
          }::numeric, ${f.ss != null ? String(f.ss) : null}::numeric)`
      ),
      sql`, `
    );

    await db.execute(sql`
      UPDATE ${parametrosCalculo} AS pc
      SET eoq_calculado = v.eoq,
          rop_calculado = v.rop,
          stock_seguridad_calculado = v.ss,
          job_id = ${jobId}::uuid,
          fecha_calculo = ${clock.now()}
      FROM (VALUES ${valores}) AS v(producto_id, eoq, rop, ss)
      WHERE pc.producto_id = v.producto_id
        AND pc.empresa_id = ${empresaId}::uuid
        AND pc.es_vigente = true
    `);
  },

  async obtenerPosiciones(empresaId: string, productoId?: string | string[]): Promise<FilaPosicionInventario[]> {
    const conditions = [
      eq(parametrosCalculo.empresaId, empresaId),
      eq(parametrosCalculo.esVigente, true),
      isNull(productos.deletedAt),
    ];
    if (Array.isArray(productoId)) {
      if (productoId.length === 0) return [];
      conditions.push(inArray(parametrosCalculo.productoId, productoId));
    } else if (productoId) {
      conditions.push(eq(parametrosCalculo.productoId, productoId));
    }

    const rows = await db
      .select({
        productoId: parametrosCalculo.productoId,
        categoriaAbc: parametrosCalculo.categoriaAbc,
        ropCalculado: parametrosCalculo.ropCalculado,
        eoqCalculado: parametrosCalculo.eoqCalculado,
        stockSeguridadCalculado: parametrosCalculo.stockSeguridadCalculado,
        stockActual: productos.stockActual,
        sku: productos.sku,
        nombre: productos.nombre,
        enTransito: sql<string>`COALESCE(SUM(CASE WHEN ${ordenesCompra.estado} = 'en_transito' THEN ${ordenesCompra.cantidadPedida} ELSE 0 END), 0)::numeric`,
      })
      .from(parametrosCalculo)
      .innerJoin(productos, eq(parametrosCalculo.productoId, productos.id))
      .leftJoin(
        ordenesCompra,
        and(eq(ordenesCompra.productoId, productos.id), eq(ordenesCompra.empresaId, productos.empresaId))
      )
      .where(and(...conditions))
      .groupBy(
        parametrosCalculo.productoId,
        parametrosCalculo.categoriaAbc,
        parametrosCalculo.ropCalculado,
        parametrosCalculo.eoqCalculado,
        parametrosCalculo.stockSeguridadCalculado,
        productos.stockActual,
        productos.sku,
        productos.nombre
      );

    return rows.map((r) => ({
      productoId: r.productoId,
      categoriaAbc: (r.categoriaAbc as CategoriaAbc | null) ?? null,
      ropCalculado: r.ropCalculado != null ? Number(r.ropCalculado) : null,
      eoqCalculado: r.eoqCalculado != null ? Number(r.eoqCalculado) : null,
      stockSeguridadCalculado: r.stockSeguridadCalculado != null ? Number(r.stockSeguridadCalculado) : null,
      stockActual: Number(r.stockActual),
      enTransito: Number(r.enTransito),
      sku: r.sku,
      nombre: r.nombre,
    }));
  },

  async obtenerFilasSistema(empresaId: string): Promise<FilaSistema[]> {
    const rows = await db
      .select({
        productoId: parametrosCalculo.productoId,
        categoriaAbc: parametrosCalculo.categoriaAbc,
        politica: parametrosCalculo.politica,
        faseArranque: parametrosCalculo.faseArranque,
        demandaPromedioDiaria: parametrosCalculo.demandaPromedioDiaria,
        demandaAnual: parametrosCalculo.demandaAnual,
        eoqCalculado: parametrosCalculo.eoqCalculado,
        ropCalculado: parametrosCalculo.ropCalculado,
        stockSeguridadCalculado: parametrosCalculo.stockSeguridadCalculado,
        intervaloRevisionDias: parametrosCalculo.intervaloRevisionDias,
        nivelObjetivoT: parametrosCalculo.nivelObjetivoT,
        diasHistorial: parametrosCalculo.diasHistorial,
        diasConVenta: parametrosCalculo.diasConVenta,
        leadTimeDias: sql<number>`COALESCE(MAX(${productoProveedores.leadTimeDias}), 3)::int`,
        leadTimeMaxDias: sql<number | null>`MAX(${productoProveedores.leadTimeMaxDias})::int`,
        intervaloPedidoDias: sql<number | null>`MAX(${productoProveedores.intervaloPedidoDias})::int`,
        stockMinimoManual: productos.stockMinimoManual,
        stockMaximoManual: productos.stockMaximoManual,
        stockActual: productos.stockActual,
        sku: productos.sku,
        nombre: productos.nombre,
      })
      .from(parametrosCalculo)
      .innerJoin(productos, eq(parametrosCalculo.productoId, productos.id))
      .leftJoin(
        productoProveedores,
        and(
          eq(productoProveedores.productoId, productos.id),
          eq(productoProveedores.empresaId, productos.empresaId),
          eq(productoProveedores.esPrincipal, true)
        )
      )
      .where(and(eq(parametrosCalculo.empresaId, empresaId), eq(parametrosCalculo.esVigente, true)))
      .groupBy(
        parametrosCalculo.productoId,
        parametrosCalculo.categoriaAbc,
        parametrosCalculo.politica,
        parametrosCalculo.faseArranque,
        parametrosCalculo.demandaPromedioDiaria,
        parametrosCalculo.demandaAnual,
        parametrosCalculo.eoqCalculado,
        parametrosCalculo.ropCalculado,
        parametrosCalculo.stockSeguridadCalculado,
        parametrosCalculo.intervaloRevisionDias,
        parametrosCalculo.nivelObjetivoT,
        parametrosCalculo.diasHistorial,
        parametrosCalculo.diasConVenta,
        productos.stockMinimoManual,
        productos.stockMaximoManual,
        productos.stockActual,
        productos.sku,
        productos.nombre
      );

    return rows.map((r) => ({
      productoId: r.productoId,
      categoriaAbc: (r.categoriaAbc as CategoriaAbc | null) ?? null,
      politica: (r.politica as PoliticaInventario) ?? 'Q',
      faseArranque: (r.faseArranque as FaseArranque) ?? 1,
      demandaPromedioDiaria: r.demandaPromedioDiaria != null ? Number(r.demandaPromedioDiaria) : null,
      demandaAnual: r.demandaAnual != null ? Number(r.demandaAnual) : null,
      eoqCalculado: r.eoqCalculado != null ? Number(r.eoqCalculado) : null,
      ropCalculado: r.ropCalculado != null ? Number(r.ropCalculado) : null,
      stockSeguridadCalculado: r.stockSeguridadCalculado != null ? Number(r.stockSeguridadCalculado) : null,
      intervaloRevisionDias: r.intervaloRevisionDias,
      nivelObjetivoT: r.nivelObjetivoT != null ? Number(r.nivelObjetivoT) : null,
      diasHistorial: Number(r.diasHistorial),
      diasConVenta: Number(r.diasConVenta),
      leadTimeDias: Number(r.leadTimeDias),
      leadTimeMaxDias: r.leadTimeMaxDias != null ? Number(r.leadTimeMaxDias) : null,
      intervaloPedidoDias: r.intervaloPedidoDias != null ? Number(r.intervaloPedidoDias) : null,
      stockMinimoManual: r.stockMinimoManual != null ? Number(r.stockMinimoManual) : null,
      stockMaximoManual: r.stockMaximoManual != null ? Number(r.stockMaximoManual) : null,
      stockActual: Number(r.stockActual),
      sku: r.sku,
      nombre: r.nombre,
    }));
  },

  /**
   * Asigna política P/Q, fase de arranque y parámetros del Sistema P a todos los productos
   * en **una sola sentencia** `UPDATE ... FROM (VALUES ...)` (ver `actualizarEoqRop`).
   */
  async asignarSistemas(empresaId: string, jobId: string, filas: FilaAsignacionSistema[]): Promise<void> {
    if (filas.length === 0) return;

    const valores = sql.join(
      filas.map(
        (f) =>
          sql`(${f.productoId}::uuid, ${f.politica}::text, ${f.faseArranque}::int, ${
            f.intervaloRevisionDias != null ? f.intervaloRevisionDias : null
          }::int, ${f.nivelObjetivoT != null ? String(f.nivelObjetivoT) : null}::numeric, ${
            f.ropCalculado != null ? String(f.ropCalculado) : null
          }::numeric, ${
            f.stockSeguridadCalculado != null ? String(f.stockSeguridadCalculado) : null
          }::numeric)`
      ),
      sql`, `
    );

    await db.execute(sql`
      UPDATE ${parametrosCalculo} AS pc
      SET politica = v.politica,
          fase_arranque = v.fase,
          intervalo_revision_dias = v.rev,
          nivel_objetivo_t = v.t,
          rop_calculado = v.rop,
          stock_seguridad_calculado = v.ss,
          job_id = ${jobId}::uuid,
          fecha_calculo = ${clock.now()}
      FROM (VALUES ${valores}) AS v(producto_id, politica, fase, rev, t, rop, ss)
      WHERE pc.producto_id = v.producto_id
        AND pc.empresa_id = ${empresaId}::uuid
        AND pc.es_vigente = true
    `);
  },

  async obtenerProveedor(empresaId: string, proveedorId: string): Promise<{ id: string; nombre: string } | null> {
    const rows = await db
      .select({ id: proveedores.id, nombre: proveedores.nombre })
      .from(proveedores)
      .where(and(eq(proveedores.empresaId, empresaId), eq(proveedores.id, proveedorId)))
      .limit(1);

    return rows[0] ?? null;
  },

  async obtenerCostoPedidoProveedor(empresaId: string, proveedorId: string): Promise<number> {
    const rows = await db
      .select({ max: sql<string | null>`MAX(${productoProveedores.costoPedido})::numeric` })
      .from(productoProveedores)
      .where(and(
        eq(productoProveedores.empresaId, empresaId),
        eq(productoProveedores.proveedorId, proveedorId)
      ));

    const max = rows[0]?.max;
    return max != null ? Number(max) : 50;
  },

  async obtenerPosicionesPorProveedor(
    empresaId: string,
    proveedorId: string
  ): Promise<PosicionProductoConsolidacion[]> {
    const rows = await db
      .select({
        productoId: parametrosCalculo.productoId,
        categoriaAbc: parametrosCalculo.categoriaAbc,
        ropCalculado: parametrosCalculo.ropCalculado,
        eoqCalculado: parametrosCalculo.eoqCalculado,
        stockActual: productos.stockActual,
        sku: productos.sku,
        nombre: productos.nombre,
        enTransito: sql<string>`COALESCE(SUM(CASE WHEN ${ordenesCompra.estado} = 'en_transito' THEN ${ordenesCompra.cantidadPedida} ELSE 0 END), 0)::numeric`,
      })
      .from(productoProveedores)
      .innerJoin(productos, eq(productoProveedores.productoId, productos.id))
      .innerJoin(
        parametrosCalculo,
        and(
          eq(parametrosCalculo.productoId, productos.id),
          eq(parametrosCalculo.empresaId, empresaId),
          eq(parametrosCalculo.esVigente, true)
        )
      )
      .leftJoin(
        ordenesCompra,
        and(eq(ordenesCompra.productoId, productos.id), eq(ordenesCompra.empresaId, productos.empresaId))
      )
      .where(
        and(
          eq(productoProveedores.empresaId, empresaId),
          eq(productoProveedores.proveedorId, proveedorId),
          isNull(productos.deletedAt)
        )
      )
      .groupBy(
        parametrosCalculo.productoId,
        parametrosCalculo.categoriaAbc,
        parametrosCalculo.ropCalculado,
        parametrosCalculo.eoqCalculado,
        productos.stockActual,
        productos.sku,
        productos.nombre
      );

    return rows.map((r) => ({
      productoId: r.productoId,
      sku: r.sku,
      nombre: r.nombre,
      categoriaAbc: (r.categoriaAbc as CategoriaAbc | null) ?? null,
      stockActual: Number(r.stockActual),
      enTransito: Number(r.enTransito),
      ropCalculado: r.ropCalculado != null ? Number(r.ropCalculado) : null,
      eoqCalculado: r.eoqCalculado != null ? Number(r.eoqCalculado) : null,
    }));
  },

  async obtenerDatosExplicacion(empresaId: string, productoId: string): Promise<DatosExplicacion | null> {
    const rows = await db
      .select({
        productoId: productos.id,
        sku: productos.sku,
        nombre: productos.nombre,
        categoriaAbc: parametrosCalculo.categoriaAbc,
        stockActual: productos.stockActual,
        ropCalculado: parametrosCalculo.ropCalculado,
        eoqCalculado: parametrosCalculo.eoqCalculado,
        demandaPromedioDiaria: parametrosCalculo.demandaPromedioDiaria,
      })
      .from(productos)
      .leftJoin(
        parametrosCalculo,
        and(
          eq(parametrosCalculo.productoId, productos.id),
          eq(parametrosCalculo.empresaId, empresaId),
          eq(parametrosCalculo.esVigente, true)
        )
      )
      .where(
        and(
          eq(productos.empresaId, empresaId),
          eq(productos.id, productoId),
          isNull(productos.deletedAt)
        )
      )
      .limit(1);

    const r = rows[0];
    if (!r) return null;

    return {
      productoId: r.productoId,
      sku: r.sku,
      nombre: r.nombre,
      categoriaAbc: (r.categoriaAbc as CategoriaAbc | null) ?? null,
      stockActual: Number(r.stockActual),
      ropCalculado: r.ropCalculado != null ? Number(r.ropCalculado) : null,
      eoqCalculado: r.eoqCalculado != null ? Number(r.eoqCalculado) : null,
      demandaPromedioDiaria: r.demandaPromedioDiaria != null ? Number(r.demandaPromedioDiaria) : null,
    };
  },
};
