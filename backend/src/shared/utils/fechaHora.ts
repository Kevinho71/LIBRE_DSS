import { z } from 'zod';

/**
 * Fecha y hora de creación explícita (ISO-8601 con zona, p. ej. `2026-11-27T12:31:11-04:00`).
 * Permite registrar un dato con su momento real de captura (estudios de usabilidad, cargas
 * históricas). Si se omite, se usa el reloj del sistema.
 */
export const fechaHoraSchema = z
  .string()
  .datetime({ offset: true, message: 'fechaHora debe ser ISO-8601 con zona horaria (ej. 2026-11-27T12:31:11-04:00)' })
  .optional();

/** Convierte `fechaHora` opcional en `Date`, o `undefined` si no se envió. */
export function aFecha(fechaHora?: string): Date | undefined {
  return fechaHora ? new Date(fechaHora) : undefined;
}
