import { hoyISO } from './format';

export type PresetFecha = 'todo' | 'hoy' | 'semana' | 'mes' | 'personalizado';

export interface RangoFecha {
  preset: PresetFecha;
  /** `YYYY-MM-DD` o vacío (sin límite). */
  desde: string;
  hasta: string;
}

export const RANGO_TODO: RangoFecha = { preset: 'todo', desde: '', hasta: '' };

/** Rango (fechas locales) de un atajo. La semana empieza el lunes; semana y mes terminan hoy. */
export function rangoDePreset(preset: Exclude<PresetFecha, 'personalizado'>, ahora: Date = new Date()): RangoFecha {
  const hoy = hoyISO(ahora);
  if (preset === 'todo') return RANGO_TODO;
  if (preset === 'hoy') return { preset, desde: hoy, hasta: hoy };
  if (preset === 'semana') {
    const diasDesdeLunes = (ahora.getDay() + 6) % 7;
    const lunes = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() - diasDesdeLunes);
    return { preset, desde: hoyISO(lunes), hasta: hoy };
  }
  const primero = new Date(ahora.getFullYear(), ahora.getMonth(), 1);
  return { preset, desde: hoyISO(primero), hasta: hoy };
}

const ETIQUETAS: Record<Exclude<PresetFecha, 'personalizado'>, string> = {
  todo: 'Fechas',
  hoy: 'Hoy',
  semana: 'Esta semana',
  mes: 'Este mes',
};

function corta(iso: string): string {
  const [, m, d] = iso.split('-');
  return d && m ? `${d}/${m}` : iso;
}

/** Texto breve para el botón del filtro según el rango activo. */
export function etiquetaRango(rango: RangoFecha): string {
  if (rango.preset !== 'personalizado') return ETIQUETAS[rango.preset];
  if (rango.desde && rango.hasta) return `${corta(rango.desde)} – ${corta(rango.hasta)}`;
  if (rango.desde) return `Desde ${corta(rango.desde)}`;
  if (rango.hasta) return `Hasta ${corta(rango.hasta)}`;
  return 'Personalizado';
}
