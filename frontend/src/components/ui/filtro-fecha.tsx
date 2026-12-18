import * as React from 'react';
import { Input } from '@/components/ui/input';
import { FiltroPopover, OpcionFiltro } from '@/components/ui/filtro-popover';
import { RANGO_TODO, etiquetaRango, rangoDePreset, type PresetFecha, type RangoFecha } from '@/lib/fechas';
import { hoyISO } from '@/lib/format';

const ATAJOS: { preset: Exclude<PresetFecha, 'personalizado'>; texto: string }[] = [
  { preset: 'todo', texto: 'Todas' },
  { preset: 'hoy', texto: 'Hoy' },
  { preset: 'semana', texto: 'Esta semana' },
  { preset: 'mes', texto: 'Este mes' },
];

export interface FiltroFechaProps {
  value: RangoFecha;
  onChange: (rango: RangoFecha) => void;
}

/** Filtro de fechas en un solo botón de embudo: hoy, esta semana, este mes o un rango personalizado. */
export const FiltroFecha: React.FC<FiltroFechaProps> = ({ value, onChange }) => {
  const personalizado = value.preset === 'personalizado';

  return (
    <FiltroPopover etiqueta={etiquetaRango(value)} activo={value.preset !== 'todo'} ariaLabel="Filtrar por fecha">
      <div className="flex flex-wrap gap-2">
        {ATAJOS.map((a) => (
          <OpcionFiltro key={a.preset} seleccionada={value.preset === a.preset} onClick={() => onChange(rangoDePreset(a.preset))}>
            {a.texto}
          </OpcionFiltro>
        ))}
        <OpcionFiltro
          seleccionada={personalizado}
          onClick={() => onChange(personalizado ? value : { ...RANGO_TODO, preset: 'personalizado', desde: value.desde, hasta: value.hasta })}
        >
          Personalizado
        </OpcionFiltro>
      </div>
      {personalizado && (
        <div className="grid grid-cols-2 gap-2">
          <label className="space-y-1 text-xs font-medium text-muted-foreground">
            Desde
            <Input
              type="date"
              value={value.desde}
              max={value.hasta || hoyISO()}
              onChange={(e) => onChange({ ...value, desde: e.target.value })}
              aria-label="Desde"
            />
          </label>
          <label className="space-y-1 text-xs font-medium text-muted-foreground">
            Hasta
            <Input
              type="date"
              value={value.hasta}
              min={value.desde || undefined}
              max={hoyISO()}
              onChange={(e) => onChange({ ...value, hasta: e.target.value })}
              aria-label="Hasta"
            />
          </label>
        </div>
      )}
    </FiltroPopover>
  );
};
