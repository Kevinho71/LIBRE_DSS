/**
 * Motor Algorítmico DSS — Estimación del índice de dispersión (ID = Var / Media) de la demanda diaria.
 * Funciones puras y determinísticas. Sin dependencia de base de datos ni de framework.
 *
 * El ID se estima con el historial real de ventas de cada producto (días sin venta cuentan como 0),
 * en lugar de asumir una constante. Si el historial es insuficiente se devuelve `null` y el
 * llamador usa el valor por defecto del motor (1.6).
 */

export const DIAS_MINIMOS_DISPERSION = 30;
export const ID_MINIMO = 1; // una demanda de Poisson tiene ID = 1; menos que eso es subdispersión
export const ID_MAXIMO = 10; // tope para que un par de picos no dispare el stock de seguridad

export interface EstadisticaDemandaDiaria {
  sumaVentas: number; // suma de x_t sobre los días con venta
  sumaCuadrados: number; // suma de x_t^2 sobre los días con venta
  diasVentana: number; // N: días calendario del historial (incluye los días sin venta)
}

export function estimarIndiceDispersion(e: EstadisticaDemandaDiaria): number | null {
  const N = e.diasVentana;
  if (!Number.isFinite(N) || N < DIAS_MINIMOS_DISPERSION) return null;
  if (e.sumaVentas <= 0) return null;

  const media = e.sumaVentas / N;
  const varianza = Math.max(0, (e.sumaCuadrados - N * media * media) / (N - 1));
  const id = varianza / media;

  return Number(Math.min(ID_MAXIMO, Math.max(ID_MINIMO, id)).toFixed(3));
}
