/**
 * Motor Algorítmico DSS — Explicador Determinístico (Épica LIB-8 / HU-34)
 * Funciones puras y determinísticas. Sin dependencia de base de datos ni de framework.
 *
 * Genera la plantilla base en español para explicar una recomendación de reabastecimiento.
 * El LLM (Gemini) solo enriquece este texto base (<=120 palabras); la plantilla garantiza
 * que siempre exista una explicación ejecutiva, incluso sin conectividad a IA.
 */

import { CategoriaAbc } from './abcService';

export interface ContextoExplicacion {
  nombre: string;
  sku: string | null;
  categoriaAbc: CategoriaAbc | null;
  stockActual: number;
  ropCalculado: number | null;
  eoqCalculado: number | null;
  demandaPromedioDiaria: number | null;
}

export function generarExplicacionBase(ctx: ContextoExplicacion): string {
  const sku = ctx.sku ? ` (${ctx.sku})` : '';
  const clase = ctx.categoriaAbc ? ` de clase ${ctx.categoriaAbc}` : '';
  const rop = ctx.ropCalculado != null ? ctx.ropCalculado : null;
  const eoq = ctx.eoqCalculado != null ? ctx.eoqCalculado : null;

  if (rop == null && eoq == null) {
    return `El producto ${ctx.nombre}${sku} no cuenta aún con parámetros de reabastecimiento calculados.`;
  }

  const partes: string[] = [];
  partes.push(`El producto ${ctx.nombre}${sku}${clase} tiene un stock actual de ${ctx.stockActual} unidades`);

  if (rop != null) {
    const estado = ctx.stockActual <= rop ? 'por debajo' : 'por encima';
    partes.push(`${estado} de su punto de reorden de ${rop} unidades`);
  }

  if (ctx.demandaPromedioDiaria != null) {
    partes.push(`con una demanda diaria promedio de ${ctx.demandaPromedioDiaria.toFixed(2)} unidades`);
  }

  if (eoq != null) {
    partes.push(`Se recomienda pedir ${eoq} unidades`);
  }

  return `${partes.join(', ')}.`;
}

/** Alerta mínima necesaria para el análisis general (ya ordenada por criticidad y déficit). */
export interface AlertaParaAnalisis {
  nombre: string;
  categoriaAbc: CategoriaAbc;
  posicionInventario: number;
  eoqSugerido: number;
}

export interface ResumenAlertas {
  total: number;
  porClase: Record<CategoriaAbc, number>;
  agotados: number;
  unidadesSugeridas: number;
  prioritarios: AlertaParaAnalisis[];
}

const MAX_PRIORITARIOS = 5;

/** Resume el panel de alertas en cifras simples. Las alertas llegan ya priorizadas. */
export function resumirAlertas(alertas: AlertaParaAnalisis[]): ResumenAlertas {
  const porClase: Record<CategoriaAbc, number> = { A: 0, B: 0, C: 0 };
  let agotados = 0;
  let unidadesSugeridas = 0;
  for (const a of alertas) {
    porClase[a.categoriaAbc] += 1;
    if (a.posicionInventario <= 0) agotados += 1;
    unidadesSugeridas += a.eoqSugerido;
  }
  return {
    total: alertas.length,
    porClase,
    agotados,
    unidadesSugeridas: Math.round(unidadesSugeridas),
    prioritarios: alertas.slice(0, MAX_PRIORITARIOS),
  };
}

/** Texto base del análisis general: siempre disponible aunque la IA falle. */
export function generarAnalisisGeneralBase(resumen: ResumenAlertas): string {
  if (resumen.total === 0) {
    return 'Por ahora ningún producto necesita reponerse: todos tienen stock suficiente para los próximos días.';
  }

  const partes: string[] = [];
  const plural = resumen.total === 1 ? 'producto necesita' : 'productos necesitan';
  partes.push(`${resumen.total} ${plural} reponerse.`);

  const clases: string[] = [];
  if (resumen.porClase.A > 0) clases.push(`${resumen.porClase.A} de clase A (los que más dinero mueven)`);
  if (resumen.porClase.B > 0) clases.push(`${resumen.porClase.B} de clase B`);
  if (resumen.porClase.C > 0) clases.push(`${resumen.porClase.C} de clase C`);
  partes.push(`Son ${clases.join(', ')}.`);

  if (resumen.agotados > 0) {
    partes.push(`${resumen.agotados} ya se agotaron y podrías estar perdiendo ventas.`);
  }

  const lista = resumen.prioritarios
    .map((p) => `${p.nombre} (pedir ${Math.round(p.eoqSugerido)})`)
    .join(', ');
  partes.push(`Empieza por: ${lista}.`);
  partes.push(`En total se sugiere pedir unas ${resumen.unidadesSugeridas} unidades.`);

  return partes.join(' ');
}
