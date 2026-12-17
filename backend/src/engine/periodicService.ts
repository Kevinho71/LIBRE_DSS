/**
 * Motor Algorítmico DSS — Sistema P de Revisión Periódica (Épica LIB-6 / HU-23)
 * Funciones puras y determinísticas. Sin dependencia de base de datos ni de framework.
 *
 * Aplica a productos de Clase C para minimizar el esfuerzo administrativo.
 * Intervalo de revisión: R = max(7, round(EOQ / d)).
 * Stock de seguridad del período de protección R + L: SS_P = z * sigma_d * sqrt(R + L), con z = 1.28.
 * Nivel objetivo de inventario: T = d * (R + L) + SS_P.
 * Sugerencia de pedido al cumplirse el ciclo de revisión: q = max(0, T - IP).
 *
 * Motor v2:
 *  - Si el proveedor solo toma pedidos cada R días (preventista semanal, ruta), el producto usa
 *    revisión periódica con ese R fijo, cualquiera sea su clase, y el z de su clase ABC: el ROP
 *    continuo no sirve si no se puede pedir cualquier día.
 *  - El período de protección incluye la variabilidad del lead time (ver ropService).
 */

import { CategoriaAbc } from './abcService';
import { estadisticasLeadTime } from './ropService';

export type PoliticaInventario = 'Q' | 'P';

export interface ParametrosSistemaP {
  demandaPromedioDiaria: number; // d (unidades/día)
  leadTimeDias: number; // L (días)
  eoq: number; // EOQ recomendado (el backend lo deriva con H = i * C; el catálogo PoC usa H explícito)
  indiceDispersion?: number; // ID (por defecto 1.6)
  z?: number; // factor de servicio (por defecto Z_SISTEMA_P)
  intervaloRevisionDias?: number | null; // R fijo impuesto por el proveedor (opcional)
  leadTimeMaxDias?: number | null; // lo máximo que suele tardar el proveedor (opcional)
}

export interface ResultadoSistemaP {
  R: number; // intervalo de revisión (días)
  sigmaD: number; // desviación estándar de la demanda diaria
  ssP: number; // stock de seguridad del período de protección R + L
  T: number; // nivel objetivo de inventario
}

export const Z_SISTEMA_P = 1.28; // 80% - 90% de nivel de servicio (Clase C)
export const INTERVALO_MINIMO_REVISION = 7; // días
export const INDICE_DISPERSION_DEFAULT = 1.6;

/**
 * Asigna la política de inventario según la criticidad ABC (HU-23):
 *  - Clases A y B: Revisión Continua (Sistema Q).
 *  - Clase C: Revisión Periódica (Sistema P).
 */
export function asignarPolitica(categoria: CategoriaAbc, intervaloPedidoDias?: number | null): PoliticaInventario {
  if (intervaloPedidoDias != null && intervaloPedidoDias > 0) return 'P';
  return categoria === 'C' ? 'P' : 'Q';
}

export function calcularSistemaP(p: ParametrosSistemaP): ResultadoSistemaP {
  const d = Math.max(0, p.demandaPromedioDiaria);
  const { medio: L, sigma: sigmaL } = estadisticasLeadTime(p.leadTimeDias, p.leadTimeMaxDias);
  const ID = p.indiceDispersion ?? INDICE_DISPERSION_DEFAULT;
  const z = p.z ?? Z_SISTEMA_P;

  const sigmaD = Math.sqrt(ID * d);

  const rCalculado = d > 0 ? Math.round(p.eoq / d) : INTERVALO_MINIMO_REVISION;
  const R = p.intervaloRevisionDias != null && p.intervaloRevisionDias > 0
    ? p.intervaloRevisionDias
    : Math.max(INTERVALO_MINIMO_REVISION, rCalculado);

  // SS_P y T se calculan con precisión completa y se redondean solo al final,
  // de modo que T incorpore el SS_P sin redondeo intermedio (oráculo PROD-004).
  const sigmaProteccion = Math.sqrt((R + L) * sigmaD * sigmaD + d * d * sigmaL * sigmaL);
  const ssP = z * sigmaProteccion;
  const T = d * (R + L) + ssP;

  return {
    R,
    sigmaD: Number(sigmaD.toFixed(2)),
    ssP: Number(ssP.toFixed(2)),
    T: Number(T.toFixed(2)),
  };
}

export function calcularSugerenciaPedido(nivelObjetivoT: number, posicionInventario: number): number {
  const cantidad = Math.max(0, nivelObjetivoT - posicionInventario);
  return Number(cantidad.toFixed(2));
}
