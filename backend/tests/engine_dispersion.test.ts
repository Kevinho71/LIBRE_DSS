import { describe, it, expect } from 'vitest';
import { estimarIndiceDispersion } from '../src/engine/dispersionService';
import { calcularRop } from '../src/engine/ropService';

describe('estimarIndiceDispersion', () => {
  it('devuelve null con historial insuficiente', () => {
    expect(estimarIndiceDispersion({ sumaVentas: 50, sumaCuadrados: 300, diasVentana: 10 })).toBeNull();
  });

  it('devuelve null sin ventas', () => {
    expect(estimarIndiceDispersion({ sumaVentas: 0, sumaCuadrados: 0, diasVentana: 100 })).toBeNull();
  });

  it('demanda constante (sin varianza) se acota a ID = 1', () => {
    // 100 días, 5 u/día todos los días: media 5, varianza 0
    expect(estimarIndiceDispersion({ sumaVentas: 500, sumaCuadrados: 2500, diasVentana: 100 })).toBe(1);
  });

  it('estima Var/Media con los días sin venta como cero', () => {
    // 100 días: 50 días con 4 u, 50 días con 0. media=2, Σx²=800, var=(800-100*4)/99=4.0404 -> ID≈2.02
    const id = estimarIndiceDispersion({ sumaVentas: 200, sumaCuadrados: 800, diasVentana: 100 });
    expect(id).toBeCloseTo(2.02, 2);
  });

  it('acota el ID máximo para evitar stock de seguridad desbordado', () => {
    expect(estimarIndiceDispersion({ sumaVentas: 100, sumaCuadrados: 1_000_000, diasVentana: 100 })).toBe(10);
  });

  it('un ID mayor eleva el stock de seguridad frente al valor por defecto', () => {
    const base = { demandaPromedioDiaria: 10, leadTimeDias: 7, categoriaAbc: 'B' as const };
    expect(calcularRop({ ...base, indiceDispersion: 3 }).ss).toBeGreaterThan(calcularRop(base).ss);
  });
});
