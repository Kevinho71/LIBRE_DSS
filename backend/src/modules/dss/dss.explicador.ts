import { GoogleGenAI } from '@google/genai';
import { env } from '../../shared/utils/env';
import {
  ContextoExplicacion,
  ResumenAlertas,
  generarAnalisisGeneralBase,
  generarExplicacionBase,
} from '../../engine/explicador';

let client: GoogleGenAI | null = null;

function getClient(): GoogleGenAI {
  if (!client) {
    if (!env.GEMINI_API_KEY) {
      throw new Error('GEMINI_API_KEY no está configurada.');
    }
    client = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
  }
  return client;
}

const REGLAS_LENGUAJE =
  'Habla con palabras de todos los días, como si le explicaras a un vendedor sin formación técnica. ' +
  'No uses "punto de reorden", "clase A/B/C", "demanda diaria promedio", "desabastecimiento" ni "EOQ": ' +
  'di "los que más dinero mueven", "lo que vendes por día" o "pedir". ' +
  'Usa solo las cifras que se te dan, redondeadas a números enteros, y no inventes ninguna.';

const PROMPT_ALERTA =
  'Eres un asistente de una plataforma de inventarios para dueños de tiendas pequeñas. ' +
  'Explica la recomendación de reabastecimiento en 3 o 4 oraciones, entre 50 y 80 palabras, en un solo párrafo. ' +
  'Primero cuenta qué pasa con el producto: cuánto queda y para cuántos días alcanza. ' +
  'Luego explica por qué importa (se pueden perder ventas y, si es de los que más dinero mueven, hay que atenderlo primero). ' +
  'Termina con cuánto conviene pedir y para cuántos días de ventas alcanza ese pedido. ' +
  REGLAS_LENGUAJE;

const PROMPT_ANALISIS =
  'Eres un asistente de una plataforma de inventarios para dueños de tiendas pequeñas. ' +
  'Haz un análisis general de todas las alertas de reabastecimiento en un solo párrafo de 4 a 6 oraciones, máximo 110 palabras. ' +
  'Cuenta el panorama (cuántos productos hay que reponer y cuántos ya se agotaron), ' +
  'qué pedir primero y por qué, y cierra con un consejo práctico para esta semana. ' +
  REGLAS_LENGUAJE;

async function generarTexto(prompt: string, datos: string): Promise<string> {
  const ai = getClient();
  const response = await ai.models.generateContent({
    model: env.GEMINI_MODEL,
    contents: [{ role: 'user', parts: [{ text: `${prompt}\n\nDatos: ${datos}` }] }],
  });

  const texto = response.text?.trim();
  if (!texto) {
    throw new Error('Gemini no devolvió contenido.');
  }
  return texto.slice(0, 1200);
}

/** Datos derivados (días de cobertura) calculados aquí: la IA no hace cuentas. */
function datosExtraAlerta(ctx: ContextoExplicacion): string {
  const extra: string[] = [];
  const d = ctx.demandaPromedioDiaria;
  if (d != null && d > 0) {
    extra.push(
      ctx.stockActual <= 0
        ? 'El producto está agotado (0 días de stock).'
        : `Con el stock actual alcanza para unos ${Math.round(ctx.stockActual / d)} días.`
    );
    if (ctx.eoqCalculado != null) {
      extra.push(`El pedido sugerido alcanza para unos ${Math.round(ctx.eoqCalculado / d)} días de ventas.`);
    }
  }
  return extra.join(' ');
}

/**
 * Enriquecimiento con Gemini de la plantilla determinística. Devuelve el texto enriquecido
 * o lanza un error para que el servicio haga fallback a la plantilla base.
 */
export async function enriquecerExplicacionConIA(ctx: ContextoExplicacion): Promise<string> {
  const datos = `${generarExplicacionBase(ctx)} ${datosExtraAlerta(ctx)}`.trim();
  return generarTexto(PROMPT_ALERTA, datos);
}

/** Análisis general de todas las alertas. Lanza error para que el servicio use la plantilla. */
export async function enriquecerAnalisisConIA(resumen: ResumenAlertas): Promise<string> {
  return generarTexto(PROMPT_ANALISIS, generarAnalisisGeneralBase(resumen));
}
