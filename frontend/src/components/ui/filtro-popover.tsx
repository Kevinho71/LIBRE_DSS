import * as React from 'react';
import { Filter } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export interface FiltroPopoverProps {
  /** Texto del botón (se oculta en celular para ahorrar espacio; ahí queda solo el embudo). */
  etiqueta: string;
  /** Hay un filtro aplicado: resalta el botón y muestra un punto. */
  activo: boolean;
  ariaLabel: string;
  children: React.ReactNode;
  className?: string;
}

/**
 * Botón de embudo que abre un panel flotante con las opciones del filtro. Un solo control compacto
 * reemplaza a los campos sueltos: cabe en la misma fila que el buscador, también en el celular.
 */
export const FiltroPopover: React.FC<FiltroPopoverProps> = ({ etiqueta, activo, ariaLabel, children, className }) => {
  const [abierto, setAbierto] = React.useState(false);
  const ref = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!abierto) return;
    const onClickFuera = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setAbierto(false);
    };
    const onEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAbierto(false);
    };
    document.addEventListener('mousedown', onClickFuera);
    document.addEventListener('keydown', onEscape);
    return () => {
      document.removeEventListener('mousedown', onClickFuera);
      document.removeEventListener('keydown', onEscape);
    };
  }, [abierto]);

  return (
    <div ref={ref} className={cn('relative shrink-0', className)}>
      <Button
        type="button"
        variant={activo ? 'default' : 'outline'}
        aria-label={ariaLabel}
        aria-expanded={abierto}
        aria-haspopup="dialog"
        onClick={() => setAbierto((v) => !v)}
        className="relative px-3 sm:min-w-28"
      >
        <Filter className="h-4 w-4" />
        <span className="hidden max-w-32 truncate sm:inline">{etiqueta}</span>
        {activo && (
          <span
            aria-hidden="true"
            className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border-2 border-background bg-amber-500 sm:hidden"
          />
        )}
      </Button>
      {abierto && (
        <div
          role="dialog"
          aria-label={ariaLabel}
          className="absolute right-0 z-30 mt-1 w-[min(18rem,calc(100vw-2rem))] space-y-3 rounded-md border bg-popover p-3 text-popover-foreground shadow-lg"
        >
          {children}
        </div>
      )}
    </div>
  );
};

export interface OpcionFiltroProps {
  seleccionada: boolean;
  onClick: () => void;
  children: React.ReactNode;
}

/** Opción tipo "chip" para el panel del filtro. */
export const OpcionFiltro: React.FC<OpcionFiltroProps> = ({ seleccionada, onClick, children }) => (
  <button
    type="button"
    aria-pressed={seleccionada}
    onClick={onClick}
    className={cn(
      'min-h-9 rounded-full border px-3 text-sm font-medium transition-colors',
      seleccionada ? 'border-primary bg-primary text-primary-foreground' : 'bg-background hover:bg-accent'
    )}
  >
    {children}
  </button>
);
