import { describe, it, expect } from 'vitest';
import { calcularRop, estadisticasLeadTime } from '../src/engine/ropService';
import { calcularSistemaP, asignarPolitica, Z_SISTEMA_P } from '../src/engine/periodicService';

/**
 * Motor v2: calendario de pedido del proveedor y variabilidad del lead time.
 * Sin los datos nuevos, el motor debe producir exactamente lo mismo que antes (oráculo intacto).
 */
describe('Motor v2 — variabilidad del lead time en el ROP', () => {
  const base = { demandaPromedioDiaria: 10, leadTimeDias: 2, categoriaAbc: 'B' as const, indiceDispersion: 2 };

  it('sin lead time máximo (o igual al mínimo) reproduce la fórmula original', () => {
    const original = calcularRop(base);
    expect(calcularRop({ ...base, leadTimeMaxDias: null })).toEqual(original);
    expect(calcularRop({ ...base, leadTimeMaxDias: 2 })).toEqual(original);
    // SS = z * sqrt(ID * d) * sqrt(L) = 1.65 * sqrt(20) * sqrt(2)
    expect(original.ss).toBeCloseTo(1.65 * Math.sqrt(20) * Math.sqrt(2), 2);
  });

  it('un proveedor que tarda entre 2 y 4 días usa L medio = 3 y suma el riesgo del lead time', () => {
    const { medio, sigma } = estadisticasLeadTime(2, 4);
    expect(medio).toBe(3);
    expect(sigma).toBeCloseTo(2 / Math.sqrt(12), 6);

    const r = calcularRop({ ...base, leadTimeMaxDias: 4 });
    const sigmaDL = Math.sqrt(3 * 20 + 100 * sigma * sigma);
    expect(r.ss).toBeCloseTo(1.65 * sigmaDL, 2);
    expect(r.rop).toBeCloseTo(10 * 3 + 1.65 * sigmaDL, 2);
    expect(r.ss).toBeGreaterThan(calcularRop(base).ss);
  });

  it('un lead time máximo menor que el mínimo se ignora', () => {
    expect(calcularRop({ ...base, leadTimeMaxDias: 1 })).toEqual(calcularRop(base));
  });
});

describe('Motor v2 — calendario de pedido del proveedor (revisión periódica)', () => {
  it('un proveedor con día fijo de pedido impone sistema P aun para clase A', () => {
    expect(asignarPolitica('A', 7)).toBe('P');
    expect(asignarPolitica('B', 7)).toBe('P');
    expect(asignarPolitica('A')).toBe('Q');
    expect(asignarPolitica('A', null)).toBe('Q');
    expect(asignarPolitica('C')).toBe('P');
  });

  it('usa el intervalo del proveedor como R y el z indicado', () => {
    const p = calcularSistemaP({
      demandaPromedioDiaria: 10,
      leadTimeDias: 2,
      eoq: 300, // sin intervalo fijo daría R = 30
      indiceDispersion: 2,
      intervaloRevisionDias: 7,
      z: 2.33,
    });
    expect(p.R).toBe(7);
    const ssEsperado = 2.33 * Math.sqrt(2 * 10) * Math.sqrt(7 + 2);
    expect(p.ssP).toBeCloseTo(ssEsperado, 2);
    expect(p.T).toBeCloseTo(10 * 9 + ssEsperado, 2);
  });

  it('sin datos nuevos conserva R = max(7, EOQ/d) y z = 1.28', () => {
    const p = calcularSistemaP({ demandaPromedioDiaria: 10, leadTimeDias: 2, eoq: 300, indiceDispersion: 2 });
    expect(p.R).toBe(30);
    expect(p.ssP).toBeCloseTo(Z_SISTEMA_P * Math.sqrt(20) * Math.sqrt(32), 2);
  });

  it('el período de protección incluye la variabilidad del lead time', () => {
    const sinVar = calcularSistemaP({ demandaPromedioDiaria: 10, leadTimeDias: 2, eoq: 70, intervaloRevisionDias: 7 });
    const conVar = calcularSistemaP({
      demandaPromedioDiaria: 10, leadTimeDias: 2, eoq: 70, intervaloRevisionDias: 7, leadTimeMaxDias: 5,
    });
    expect(conVar.T).toBeGreaterThan(sinVar.T);
  });
});
