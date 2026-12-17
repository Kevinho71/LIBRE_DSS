import React from 'react';
import { Gauge, Loader2, RefreshCw } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { FaseArranqueBadge } from '@/components/dss/FaseArranqueBadge';
import { useAlertasMinMax } from '@/hooks/useSistemas';
import type { AlertaMinMax } from '@libredss/shared';

const ETIQUETA_TIPO: Record<AlertaMinMax['tipo'], string> = {
  bajo_minimo: 'Bajo mínimo',
  sobre_maximo: 'Sobre máximo',
};

function fmt(valor: number | null): string {
  if (valor == null) return '—';
  return Number.isInteger(valor) ? String(valor) : valor.toFixed(2);
}

/** Alertas Min/Max de productos que aún no tienen historial suficiente para el motor (HU-38). */
export const MinMaxAlertasCard: React.FC = () => {
  const consulta = useAlertasMinMax();
  const alertas = consulta.data?.alertas ?? [];

  return (
    <Card>
      <CardHeader className="flex-col gap-3 space-y-0 pb-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <CardTitle className="flex items-center gap-2 text-base">
            <Gauge className="h-4 w-4 text-primary" />
            Arranque en frío (Min/Max manual)
          </CardTitle>
          <CardDescription>
            Productos con menos de 60 días de historial o menos de 20 días con venta: se vigilan con los umbrales
            que defines a mano.
          </CardDescription>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void consulta.refetch()}
          disabled={consulta.isFetching}
          aria-label="Actualizar alertas Min/Max"
        >
          {consulta.isFetching ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
          Actualizar Min/Max
        </Button>
      </CardHeader>
      <CardContent>
        {consulta.isError ? (
          <Alert variant="destructive">
            <AlertDescription>No se pudieron obtener las alertas Min/Max.</AlertDescription>
          </Alert>
        ) : consulta.isLoading ? (
          <div className="flex justify-center py-6">
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
          </div>
        ) : alertas.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No hay alertas Min/Max. Los productos nuevos solo alertan si tienen umbrales mínimo o máximo definidos.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Producto</TableHead>
                  <TableHead>Fase</TableHead>
                  <TableHead>Alerta</TableHead>
                  <TableHead className="text-right">Stock</TableHead>
                  <TableHead className="text-right">Mín. / Máx.</TableHead>
                  <TableHead className="text-right">Cantidad sugerida</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {alertas.map((a) => (
                  <TableRow key={a.productoId}>
                    <TableCell primary>
                      <div className="font-medium text-foreground">{a.nombre}</div>
                      {a.sku && <div className="text-xs text-muted-foreground">SKU {a.sku}</div>}
                    </TableCell>
                    <TableCell secondary label="Fase">
                      <FaseArranqueBadge fase={a.faseArranque} />
                    </TableCell>
                    <TableCell label="Alerta">
                      <Badge variant={a.tipo === 'bajo_minimo' ? 'destructive' : 'secondary'}>{ETIQUETA_TIPO[a.tipo]}</Badge>
                    </TableCell>
                    <TableCell label="Stock" className="text-right text-xs">{fmt(a.stockActual)}</TableCell>
                    <TableCell secondary label="Mín. / Máx." className="text-right text-xs">
                      {fmt(a.stockMinimoManual)} / {fmt(a.stockMaximoManual)}
                    </TableCell>
                    <TableCell label="Sugerido" className="text-right text-sm font-bold text-foreground">{fmt(a.cantidadSugerida)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
