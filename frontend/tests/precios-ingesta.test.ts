import { describe, it, expect } from 'vitest';
import { precioReciboDifiere } from '@/lib/preciosIngesta';

describe('precioReciboDifiere', () => {
  it('devuelve el precio del recibo cuando difiere del catálogo', () => {
    expect(precioReciboDifiere('25', 20)).toBe(25);
    expect(precioReciboDifiere('15.5', 20)).toBe(15.5);
  });

  it('no hay diferencia si los precios coinciden (incluso con redondeo de centavos)', () => {
    expect(precioReciboDifiere('20', 20)).toBeNull();
    expect(precioReciboDifiere('20.00', 20)).toBeNull();
    expect(precioReciboDifiere('20.004', 20)).toBeNull();
  });

  it('no hay nada que decidir si el recibo no trae precio o es inválido', () => {
    expect(precioReciboDifiere('', 20)).toBeNull();
    expect(precioReciboDifiere('   ', 20)).toBeNull();
    expect(precioReciboDifiere('0', 20)).toBeNull();
    expect(precioReciboDifiere('-3', 20)).toBeNull();
    expect(precioReciboDifiere('abc', 20)).toBeNull();
  });

  it('no compara si el catálogo no tiene precio', () => {
    expect(precioReciboDifiere('25', 0)).toBeNull();
    expect(precioReciboDifiere('25', null)).toBeNull();
    expect(precioReciboDifiere('25', undefined)).toBeNull();
  });
});
