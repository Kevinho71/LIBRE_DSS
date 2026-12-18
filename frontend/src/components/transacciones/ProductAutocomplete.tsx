import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronDown, Loader2, Search, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useProductSearch } from '@/hooks/useProductSearch';
import { ClaseAbcBadge } from '@/components/abc/ClaseAbcBadge';
import { formatCurrency } from '@/lib/format';
import { cn } from '@/lib/utils';
import { productosApi, type ProductoBusqueda } from '@/api/productos.api';

const LIMITE_LISTA = 100;

export interface ProductAutocompleteProps {
  value: ProductoBusqueda | null;
  onChange: (producto: ProductoBusqueda | null) => void;
  placeholder?: string;
  autoFocus?: boolean;
  id?: string;
  error?: string;
  disabled?: boolean;
  /** Reemplaza la línea de metadatos cuando hay un producto seleccionado (p. ej. coincidencia IA). */
  detalleSeleccion?: React.ReactNode;
  /** Muestra el botón que despliega la lista completa del catálogo (por defecto sí). */
  conLista?: boolean;
}

export const ProductAutocomplete: React.FC<ProductAutocompleteProps> = ({
  value,
  onChange,
  placeholder = 'Buscar producto por nombre o SKU…',
  autoFocus,
  id,
  error,
  disabled,
  detalleSeleccion,
  conLista = true,
}) => {
  const [termino, setTermino] = useState('');
  const [abierto, setAbierto] = useState(false);
  const [activo, setActivo] = useState(0);
  const [verTodos, setVerTodos] = useState(false);
  const contenedorRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const { items: resultados, isLoading: buscando } = useProductSearch(termino);
  const hayBusqueda = termino.trim().length >= 2;

  // Lista completa del catálogo: se carga solo cuando se despliega (misma clave que la de Venta).
  const listaQuery = useQuery({
    queryKey: ['productos', 'lista-venta'],
    queryFn: ({ signal }) => productosApi.buscar('', LIMITE_LISTA, signal),
    enabled: conLista && verTodos,
    staleTime: 30_000,
  });
  const items = hayBusqueda ? resultados : listaQuery.data?.items ?? [];
  const isLoading = hayBusqueda ? buscando : conLista && verTodos && listaQuery.isLoading;
  const listId = useMemo(() => `${id ?? 'producto'}-lista`, [id]);

  useEffect(() => {
    const onClickFuera = (event: MouseEvent) => {
      if (contenedorRef.current && !contenedorRef.current.contains(event.target as Node)) {
        setAbierto(false);
      }
    };
    document.addEventListener('mousedown', onClickFuera);
    return () => document.removeEventListener('mousedown', onClickFuera);
  }, []);

  useEffect(() => {
    setActivo(0);
  }, [items]);

  const seleccionar = (producto: ProductoBusqueda) => {
    onChange(producto);
    setTermino('');
    setAbierto(false);
    setVerTodos(false);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (!abierto || items.length === 0) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActivo((i) => Math.min(i + 1, items.length - 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActivo((i) => Math.max(i - 1, 0));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const elegido = items[activo];
      if (elegido) seleccionar(elegido);
    } else if (event.key === 'Escape') {
      setAbierto(false);
      setVerTodos(false);
    }
  };

  if (value) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-md border bg-muted/40 px-3 py-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-foreground">{value.nombre}</p>
          <p className="text-xs text-muted-foreground">
            {detalleSeleccion ?? (
              <>
                {value.sku ? `SKU ${value.sku} · ` : ''}
                Stock {value.stockActual} {value.unidadMedida} · {formatCurrency(value.precioVenta)}
              </>
            )}
          </p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={disabled}
          onClick={() => {
            onChange(null);
            setTermino('');
            window.setTimeout(() => inputRef.current?.focus(), 0);
          }}
          aria-label="Cambiar producto"
        >
          <X className="h-4 w-4" />
          Cambiar
        </Button>
      </div>
    );
  }

  const mostrarLista = abierto && (hayBusqueda || (conLista && verTodos));

  return (
    <div ref={contenedorRef} className="relative w-full">
      <div className="relative">
        <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground pointer-events-none" />
        <Input
          ref={inputRef}
          id={id}
          role="combobox"
          aria-expanded={mostrarLista}
          aria-controls={listId}
          aria-autocomplete="list"
          autoComplete="off"
          autoFocus={autoFocus}
          disabled={disabled}
          value={termino}
          placeholder={placeholder}
          error={error}
          className={conLista ? 'pl-9 pr-10' : 'pl-9'}
          onChange={(e) => {
            setTermino(e.target.value);
            setAbierto(true);
          }}
          onFocus={() => setAbierto(true)}
          onKeyDown={handleKeyDown}
        />
        {isLoading && (
          <Loader2
            className={cn('absolute top-2.5 h-4 w-4 animate-spin text-muted-foreground', conLista ? 'right-10' : 'right-3')}
          />
        )}
        {conLista && (
          <button
            type="button"
            disabled={disabled}
            aria-label="Ver lista de productos"
            aria-expanded={verTodos}
            onClick={() => {
              const abrir = !(verTodos && abierto);
              setVerTodos(abrir);
              setAbierto(abrir);
              if (abrir) setTermino('');
            }}
            className="absolute right-1 top-1 flex h-8 w-8 items-center justify-center rounded text-muted-foreground hover:bg-accent disabled:opacity-50"
          >
            <ChevronDown className={cn('h-4 w-4 transition-transform', verTodos && abierto && 'rotate-180')} />
          </button>
        )}
      </div>

      {mostrarLista && (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-20 mt-1 max-h-64 w-full overflow-y-auto rounded-md border bg-popover p-1 shadow-lg"
        >
          {items.length === 0 && !isLoading ? (
            <li className="px-3 py-2 text-sm text-muted-foreground">
              {hayBusqueda ? 'Sin coincidencias' : 'Aún no hay productos en el catálogo.'}
            </li>
          ) : (
            items.map((producto, index) => (
              <li
                key={producto.id}
                role="option"
                aria-selected={index === activo}
                onMouseEnter={() => setActivo(index)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => seleccionar(producto)}
                className={cn(
                  'cursor-pointer rounded-sm px-3 py-2 text-sm',
                  index === activo ? 'bg-accent text-accent-foreground' : 'hover:bg-accent/60'
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex min-w-0 items-center gap-2">
                    <ClaseAbcBadge categoria={producto.categoriaAbc} />
                    <span className="truncate font-medium text-foreground">{producto.nombre}</span>
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground">{formatCurrency(producto.precioVenta)}</span>
                </div>
                <div className="text-xs text-muted-foreground">
                  {producto.sku ? `SKU ${producto.sku} · ` : ''}Stock {producto.stockActual} {producto.unidadMedida}
                </div>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
};
