import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Eye,
  Loader2,
  PackagePlus,
  RotateCcw,
  ShoppingCart,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { FiltroFecha } from '@/components/ui/filtro-fecha';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ProductAutocomplete } from '@/components/transacciones/ProductAutocomplete';
import { TipoTransaccionBadge } from '@/components/transacciones/TipoTransaccionBadge';
import { EstadoPagoBadge } from '@/components/transacciones/EstadoPagoBadge';
import { useTransacciones } from '@/hooks/useTransacciones';
import { transaccionesApi, type FiltrosTransacciones, type TransaccionItem } from '@/api/transacciones.api';
import type { ProductoBusqueda } from '@/api/productos.api';
import { ApiError } from '@/api/client';
import { TIPOS_FILTRO, formatCurrency, formatDate, labelEstadoPago } from '@/lib/format';
import { RANGO_TODO, type RangoFecha } from '@/lib/fechas';
import { ROUTES } from '@/lib/routes';
import type { EstadoPagoTransaccion, TipoTransaccion } from '@libredss/shared';

const LIMITE = 20;

export const KardexPage: React.FC = () => {
  const queryClient = useQueryClient();

  const [tipo, setTipo] = useState<TipoTransaccion | ''>('');
  const [estadoPago, setEstadoPago] = useState<EstadoPagoTransaccion | ''>('');
  const [rango, setRango] = useState<RangoFecha>(RANGO_TODO);
  const [producto, setProducto] = useState<ProductoBusqueda | null>(null);
  const [page, setPage] = useState(1);

  const [notaAbierta, setNotaAbierta] = useState<string | null>(null);
  const [actualizandoId, setActualizandoId] = useState<string | null>(null);
  const [errorAccion, setErrorAccion] = useState<string | null>(null);

  const filtros: FiltrosTransacciones = {
    page,
    limit: LIMITE,
    ...(tipo ? { tipo } : {}),
    ...(estadoPago ? { estadoPago } : {}),
    ...(rango.desde ? { desde: rango.desde } : {}),
    ...(rango.hasta ? { hasta: rango.hasta } : {}),
    ...(producto ? { productoId: producto.id } : {}),
  };

  const { data, isLoading, isFetching, isError } = useTransacciones(filtros);

  const notaQuery = useQuery({
    queryKey: ['transacciones', 'nota', notaAbierta],
    queryFn: () => transaccionesApi.obtenerPorNota(notaAbierta as string),
    enabled: Boolean(notaAbierta),
  });

  const hayFiltros = Boolean(tipo || estadoPago || producto || rango.preset !== 'todo');

  const reiniciarFiltros = () => {
    setTipo('');
    setEstadoPago('');
    setRango(RANGO_TODO);
    setProducto(null);
    setPage(1);
  };

  const marcarPagado = async (item: TransaccionItem) => {
    setErrorAccion(null);
    setActualizandoId(item.id);
    try {
      if (item.notaId) {
        await transaccionesApi.actualizarPagoPorNota(item.notaId, 'credito_pagado');
      } else {
        await transaccionesApi.actualizarPago(item.id, 'credito_pagado');
      }
      await queryClient.invalidateQueries({ queryKey: ['transacciones'] });
    } catch (err) {
      setErrorAccion(err instanceof ApiError ? err.message : 'No se pudo actualizar el estado de pago.');
    } finally {
      setActualizandoId(null);
    }
  };

  const paginacion = data?.paginacion;
  const items = data?.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground flex items-center gap-2">
            <ClipboardList className="h-6 w-6 text-primary" />
            Kardex / Historial
          </h1>
          <p className="text-sm text-muted-foreground">Movimientos de inventario con filtros por fecha, tipo y producto (HU-14).</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild>
            <Link to={ROUTES.venta}>
              <ShoppingCart className="h-4 w-4" />
              Nueva venta
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to={ROUTES.ingreso}>
              <PackagePlus className="h-4 w-4" />
              Ingreso
            </Link>
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="space-y-2 p-3 sm:p-4">
          <div className="flex items-start gap-2">
            <div className="min-w-0 flex-1">
              <ProductAutocomplete
                id="kardex-producto"
                value={producto}
                onChange={(p) => {
                  setProducto(p);
                  setPage(1);
                }}
              />
            </div>
            <FiltroFecha
              value={rango}
              onChange={(r) => {
                setRango(r);
                setPage(1);
              }}
            />
            {hayFiltros && (
              <Button type="button" variant="ghost" size="icon" aria-label="Limpiar filtros" onClick={reiniciarFiltros}>
                <RotateCcw className="h-4 w-4" />
              </Button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Select
              id="kardex-tipo"
              aria-label="Filtrar por tipo"
              value={tipo}
              onChange={(e) => {
                setTipo(e.target.value as TipoTransaccion | '');
                setPage(1);
              }}
            >
              <option value="">Tipo: todos</option>
              {TIPOS_FILTRO.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </Select>
            <Select
              id="kardex-estado"
              aria-label="Filtrar por estado de pago"
              value={estadoPago}
              onChange={(e) => {
                setEstadoPago(e.target.value as EstadoPagoTransaccion | '');
                setPage(1);
              }}
            >
              <option value="">Pago: todos</option>
              <option value="contado">Contado</option>
              <option value="credito_pendiente">Crédito pendiente</option>
              <option value="credito_pagado">Crédito pagado</option>
            </Select>
          </div>
        </CardContent>
      </Card>

      {errorAccion && (
        <Alert variant="destructive">
          <AlertDescription>{errorAccion}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0 pb-3">
          <div>
            <CardTitle className="text-base">Movimientos</CardTitle>
            <CardDescription>
              {paginacion ? `${paginacion.total} registro(s)` : 'Cargando…'}
            </CardDescription>
          </div>
          {isFetching && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
        </CardHeader>
        <CardContent>
          {isError ? (
            <Alert variant="destructive">
              <AlertDescription>No se pudo cargar el historial de transacciones.</AlertDescription>
            </Alert>
          ) : isLoading ? (
            <div className="flex justify-center py-10">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
            </div>
          ) : items.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">No hay movimientos para los filtros seleccionados.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Fecha</TableHead>
                  <TableHead>Producto</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead className="text-right">Cantidad</TableHead>
                  <TableHead className="text-right">Costo unit.</TableHead>
                  <TableHead className="text-right">Precio venta</TableHead>
                  <TableHead>Pago</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell label="Fecha" className="whitespace-nowrap text-xs">{formatDate(item.fechaEvento)}</TableCell>
                    <TableCell primary>
                      <div className="font-medium text-foreground">{item.producto?.nombre ?? item.productoId.slice(0, 8)}</div>
                      {item.producto?.sku && (
                        <div className="text-xs text-muted-foreground">SKU {item.producto.sku}</div>
                      )}
                    </TableCell>
                    <TableCell label="Tipo">
                      <TipoTransaccionBadge tipo={item.tipo} />
                    </TableCell>
                    <TableCell label="Cantidad" className="text-right font-medium">{item.cantidad}</TableCell>
                    <TableCell secondary label="Costo unit." className="text-right text-xs">{formatCurrency(item.costoUnitarioHistorico)}</TableCell>
                    <TableCell secondary label="Precio venta" className="text-right text-xs">
                      {item.precioVentaHistorico != null ? formatCurrency(item.precioVentaHistorico) : '—'}
                    </TableCell>
                    <TableCell label="Pago">
                      <EstadoPagoBadge estado={item.estadoPago} />
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-1">
                        {item.notaId && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setNotaAbierta(item.notaId)}
                            aria-label="Ver nota de venta"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Nota
                          </Button>
                        )}
                        {item.estadoPago === 'credito_pendiente' && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={actualizandoId === item.id}
                            onClick={() => void marcarPagado(item)}
                          >
                            {actualizandoId === item.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            )}
                            Pagado
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}

          {paginacion && paginacion.totalPaginas > 1 && (
            <div className="mt-4 flex items-center justify-between border-t pt-4">
              <span className="text-xs text-muted-foreground">
                Página {paginacion.pagina} de {paginacion.totalPaginas}
              </span>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={paginacion.pagina <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ArrowLeft className="h-4 w-4" />
                  Anterior
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={paginacion.pagina >= paginacion.totalPaginas}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Siguiente
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={Boolean(notaAbierta)} onOpenChange={(open) => !open && setNotaAbierta(null)} aria-label="Detalle de nota de venta">
        <DialogHeader>
          <DialogTitle>Nota de venta</DialogTitle>
          <DialogDescription>
            {notaAbierta ? `Identificador ${notaAbierta.slice(0, 8)}…` : ''}
          </DialogDescription>
        </DialogHeader>

        {notaQuery.isLoading ? (
          <div className="flex justify-center py-6">
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
          </div>
        ) : notaQuery.isError ? (
          <Alert variant="destructive">
            <AlertDescription>No se pudo cargar la nota de venta.</AlertDescription>
          </Alert>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Producto</TableHead>
                <TableHead className="text-right">Cantidad</TableHead>
                <TableHead className="text-right">Precio</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(notaQuery.data?.items ?? []).map((item) => (
                <TableRow key={item.id}>
                  <TableCell primary>
                    <div className="font-medium text-foreground">{item.producto?.nombre ?? item.productoId.slice(0, 8)}</div>
                    <div className="text-xs text-muted-foreground">{labelEstadoPago(item.estadoPago)}</div>
                  </TableCell>
                  <TableCell label="Cantidad" className="text-right">{item.cantidad}</TableCell>
                  <TableCell label="Precio" className="text-right text-xs">
                    {item.precioVentaHistorico != null ? formatCurrency(item.precioVentaHistorico) : '—'}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => setNotaAbierta(null)}>
            Cerrar
          </Button>
        </DialogFooter>
      </Dialog>
    </div>
  );
};
