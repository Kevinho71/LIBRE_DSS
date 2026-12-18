import { GoogleGenAI } from '@google/genai';
import { env } from '../../shared/utils/env';
import { ContextoExplicacion, generarExplicacionBase } from '../../engine/explicador';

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

const SYSTEM_PROMPT =
  'Eres un asistente de una plataforma de inventarios para dueños de tiendas pequeñas, sin formación técnica. ' +
  'Explica la recomendación de reabastecimiento en 2 oraciones cortas, máximo 35 palabras en total, ' +
  'con palabras de todos los días, como si hablaras con un vendedor. ' +
  'Di cuánto queda, cuánto conviene pedir y por qué, sin tecnicismos: no uses "punto de reorden", ' +
  '"clase A/B/C", "demanda diaria promedio", "desabastecimiento" ni "EOQ". ' +
  'Usa solo las cifras que se te dan, redondeadas a números enteros, y no inventes ninguna.';

/**
 * Enriquecimiento con Gemini de la plantilla determinística. Devuelve el texto enriquecido
 * o lanza un error para que el servicio haga fallback a la plantilla base.
 */
export async function enriquecerExplicacionConIA(ctx: ContextoExplicacion): Promise<string> {
  const base = generarExplicacionBase(ctx);
  const ai = getClient();

  const response = await ai.models.generateContent({
    model: env.GEMINI_MODEL,
    contents: [{ role: 'user', parts: [{ text: `${SYSTEM_PROMPT}\n\nDatos: ${base}` }] }],
  });

  const texto = response.text?.trim();
  if (!texto) {
    throw new Error('Gemini no devolvió contenido para la explicación.');
  }

  return texto.slice(0, 1200);
}
