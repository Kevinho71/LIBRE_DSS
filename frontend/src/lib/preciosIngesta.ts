const TOLERANCIA = 0.005;

/**
 * Devuelve el precio del recibo si difiere del precio vigente del catálogo, o null si no hay nada
 * que decidir (campo vacío, sin precio en el catálogo o diferencia de centavos).
 */
export function precioReciboDifiere(precioRecibo: string, precioCatalogo: number | null | undefined): number | null {
  if (precioRecibo.trim() === '' || precioCatalogo == null || !(precioCatalogo > 0)) return null;
  const n = Number(precioRecibo);
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.abs(n - precioCatalogo) > TOLERANCIA ? n : null;
}
