import React from 'react';
import { CalendarClock, Loader2, RefreshCw } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ClaseAbcBadge } from '@/components/abc/ClaseAbcBadge';
import { FaseArranqueBadge } from '@/components/dss/FaseArranqueBadge';
import { useRevisionPeriodica } from '@/hooks/useAlertas';

function fmt(valor: number): string {
  return Number.isInteger(valor) ? String(valor) : valor.toFixed(2);
}

/**
 * Sugerencias de pedido del Sistema P (clase C o proveedor con día fijo): q = T − posición de
 * inventario. Solo aplican el día de revisión del proveedor; el botón las consulta bajo demanda.
 */
export const RevisionPeriodicaCard: React.FC = () => {
  const consulta = useRevisionPeriodica();
  const sugerencias = consulta.data?.sugerencias ?? [];

  return (
    <Card>
      <CardHeader className="flex-col gap-3 space-y-0 pb-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <CardTitle className="flex items-center gap-2 text-base">
            <CalendarClock className="h-4 w-4 text-primary" />
            Revisión periódica (Sistema P)
          </CardTitle>
          <CardDescription>
            Pedido sugerido <strong>q = T − posición</strong> para productos que se piden solo el día de visita del
            proveedor. Úsalo cuando toque revisar a ese proveedor.
          </CardDescription>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void consulta.refetch()}
          disabled={consulta.isFetching}
          aria-label="Obtener sugerencias de revisión periódica"
        >
          {consulta.isFetching ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
          Obtener sugerencias
        </Button>
      </CardHeader>
      <CardContent>
        {consulta.isError ? (
          <Alert variant="destructive">
            <AlertDescription>No se pudieron obtener las sugerencias de revisión periódica.</AlertDescription>
          </Alert>
        ) : consulta.isLoading ? (
          <div className="flex justify-center py-6">
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
          </div>
        ) : sugerencias.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Ningún producto del Sistema P necesita pedido ahora (posición igual o mayor que T). Si cargaste ventas
            nuevas, usa «Recalcular todo» para actualizar T.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Clase</TableHead>
                  <TableHead>Producto</TableHead>
                  <TableHead>Fase</TableHead>
                  <TableHead className="text-right">R (días)</TableHead>
                  <TableHead className="text-right">T</TableHead>
                  <TableHead className="text-right">Posición</TableHead>
                  <TableHead className="text-right">Pedir (q)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sugerencias.map((s) => (
                  <TableRow key={s.productoId}>
                    <TableCell label="Clase">
                      <ClaseAbcBadge categoria={s.categoriaAbc} />
                    </TableCell>
                    <TableCell primary>
                      <div className="font-medium text-foreground">{s.nombre}</div>
                      {s.sku && <div className="text-xs text-muted-foreground">SKU {s.sku}</div>}
                    </TableCell>
                    <TableCell secondary label="Fase">
                      <FaseArranqueBadge fase={s.faseArranque} />
                    </TableCell>
                    <TableCell secondary label="R (días)" className="text-right text-xs">{s.intervaloRevisionDias ?? '—'}</TableCell>
                    <TableCell secondary label="T" className="text-right text-xs">{fmt(s.nivelObjetivoT)}</TableCell>
                    <TableCell label="Posición" className="text-right text-xs">{fmt(s.posicionInventario)}</TableCell>
                    <TableCell label="Pedir (q)" className="text-right text-sm font-bold text-foreground">{fmt(s.cantidadSugerida)}</TableCell>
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
