import * as React from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

export const Table = React.forwardRef<HTMLTableElement, React.HTMLAttributes<HTMLTableElement>>(
  ({ className, ...props }, ref) => (
    <div className="relative w-full overflow-auto">
      <table ref={ref} className={cn('responsive-table w-full caption-bottom text-sm', className)} {...props} />
    </div>
  )
);
Table.displayName = 'Table';

export const TableHeader = React.forwardRef<HTMLTableSectionElement, React.HTMLAttributes<HTMLTableSectionElement>>(
  ({ className, ...props }, ref) => (
    <thead ref={ref} className={cn('[&_tr]:border-b', className)} {...props} />
  )
);
TableHeader.displayName = 'TableHeader';

/** Filas visibles en celular antes de tocar "Ver más". */
const FILAS_EN_CELULAR = 5;

export const TableBody = React.forwardRef<HTMLTableSectionElement, React.HTMLAttributes<HTMLTableSectionElement>>(
  ({ className, children, ...props }, ref) => {
    const [todas, setTodas] = React.useState(false);
    const filas = React.Children.toArray(children) as React.ReactElement<{ className?: string }>[];
    const ocultas = filas.length - FILAS_EN_CELULAR;

    return (
      <tbody ref={ref} className={cn('[&_tr:last-child]:border-0', className)} {...props}>
        {filas.map((fila, i) =>
          !todas && i >= FILAS_EN_CELULAR
            ? React.cloneElement(fila, { className: cn(fila.props.className, 'max-md:!hidden') })
            : fila
        )}
        {ocultas > 0 && (
          <tr data-more="" className="md:hidden">
            <td>
              <button
                type="button"
                aria-expanded={todas}
                onClick={() => setTodas((v) => !v)}
                className="flex h-11 w-full items-center justify-center gap-1 rounded-lg border bg-card text-sm font-semibold text-primary"
              >
                {todas ? 'Ver menos' : `Ver ${ocultas} más`}
                <ChevronDown className={cn('h-4 w-4 transition-transform', todas && 'rotate-180')} />
              </button>
            </td>
          </tr>
        )}
      </tbody>
    );
  }
);
TableBody.displayName = 'TableBody';

export const TableRow = React.forwardRef<HTMLTableRowElement, React.HTMLAttributes<HTMLTableRowElement>>(
  ({ className, children, ...props }, ref) => {
    const [abierta, setAbierta] = React.useState(false);
    const conDetalle = React.Children.toArray(children).some(
      (c) => React.isValidElement<TableCellProps>(c) && c.props.secondary
    );

    return (
      <tr
        ref={ref}
        data-open={abierta || undefined}
        className={cn('border-b transition-colors hover:bg-muted/40 data-[state=selected]:bg-muted', className)}
        {...props}
      >
        {children}
        {conDetalle && (
          <td data-toggle="" className="md:hidden">
            <button
              type="button"
              aria-expanded={abierta}
              onClick={() => setAbierta((v) => !v)}
              className="flex h-9 w-full items-center justify-center gap-1 text-xs font-semibold text-primary"
            >
              {abierta ? 'Ocultar detalle' : 'Ver detalle'}
              <ChevronDown className={cn('h-4 w-4 transition-transform', abierta && 'rotate-180')} />
            </button>
          </td>
        )}
      </tr>
    );
  }
);
TableRow.displayName = 'TableRow';

export const TableHead = React.forwardRef<HTMLTableCellElement, React.ThHTMLAttributes<HTMLTableCellElement>>(
  ({ className, ...props }, ref) => (
    <th
      ref={ref}
      className={cn(
        'h-10 px-3 text-left align-middle text-xs font-semibold uppercase tracking-wide text-muted-foreground',
        className
      )}
      {...props}
    />
  )
);
TableHead.displayName = 'TableHead';

export interface TableCellProps extends React.TdHTMLAttributes<HTMLTableCellElement> {
  /** Nombre de la columna, mostrado sobre el valor en celular. Sin él, la celda ocupa todo el ancho. */
  label?: string;
  /** Columna que identifica la fila: en celular va primero. */
  primary?: boolean;
  /** Columna de detalle: en celular queda oculta hasta tocar "Ver detalle". */
  secondary?: boolean;
}

export const TableCell = React.forwardRef<HTMLTableCellElement, TableCellProps>(
  ({ className, label, primary, secondary, ...props }, ref) => (
    <td
      ref={ref}
      data-label={label}
      data-primary={primary || undefined}
      data-secondary={secondary || undefined}
      className={cn('px-3 py-2.5 align-middle', className)}
      {...props}
    />
  )
);
TableCell.displayName = 'TableCell';
