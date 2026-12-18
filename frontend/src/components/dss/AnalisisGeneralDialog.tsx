import React, { useEffect } from 'react';
import { Loader2, Sparkles } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Dialog, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useAnalizarAlertas } from '@/hooks/useAlertas';
import { ApiError } from '@/api/client';

export interface AnalisisGeneralDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Análisis general de todas las alertas de reabastecimiento en lenguaje simple.
 * El backend parte de un resumen determinístico y, si hay cuota, la IA lo redacta.
 */
export const AnalisisGeneralDialog: React.FC<AnalisisGeneralDialogProps> = ({ open, onOpenChange }) => {
  const analizar = useAnalizarAlertas();

  useEffect(() => {
    if (open) analizar.mutate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const resultado = analizar.data;

  return (
    <Dialog open={open} onOpenChange={onOpenChange} aria-label="Análisis general de las alertas">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-primary" />
          Análisis general de las alertas
        </DialogTitle>
        <DialogDescription>Resumen de todo lo que conviene reponer</DialogDescription>
      </DialogHeader>

      {analizar.isPending ? (
        <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin text-primary" />
          Analizando tus alertas…
        </div>
      ) : analizar.isError ? (
        <Alert variant="destructive">
          <AlertDescription>
            {analizar.error instanceof ApiError ? analizar.error.message : 'No se pudo generar el análisis.'}
          </AlertDescription>
        </Alert>
      ) : resultado ? (
        <div className="space-y-3">
          <p className="text-sm leading-relaxed text-foreground">{resultado.analisis}</p>
          <Badge variant={resultado.fuente === 'gemini' ? 'default' : 'outline'}>
            {resultado.fuente === 'gemini' ? 'Generado con IA' : 'Resumen automático'}
          </Badge>
        </div>
      ) : null}

      <DialogFooter>
        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
          Cerrar
        </Button>
      </DialogFooter>
    </Dialog>
  );
};
