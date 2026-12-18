import React, { useState } from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { FiltroFecha } from '@/components/ui/filtro-fecha';
import { RANGO_TODO, etiquetaRango, rangoDePreset, type RangoFecha } from '@/lib/fechas';

describe('rangoDePreset', () => {
  // Miércoles 14 de octubre de 2026.
  const miercoles = new Date(2026, 9, 14);

  it('hoy: desde y hasta son el mismo día', () => {
    expect(rangoDePreset('hoy', miercoles)).toEqual({ preset: 'hoy', desde: '2026-10-14', hasta: '2026-10-14' });
  });

  it('esta semana: del lunes a hoy', () => {
    expect(rangoDePreset('semana', miercoles)).toEqual({ preset: 'semana', desde: '2026-10-12', hasta: '2026-10-14' });
  });

  it('esta semana: un domingo pertenece a la semana que empezó el lunes anterior', () => {
    const domingo = new Date(2026, 9, 18);
    expect(rangoDePreset('semana', domingo).desde).toBe('2026-10-12');
  });

  it('esta semana puede cruzar de mes', () => {
    expect(rangoDePreset('semana', new Date(2026, 10, 3)).desde).toBe('2026-11-02');
    expect(rangoDePreset('semana', new Date(2026, 9, 1)).desde).toBe('2026-09-28');
  });

  it('este mes: del día 1 a hoy', () => {
    expect(rangoDePreset('mes', miercoles)).toEqual({ preset: 'mes', desde: '2026-10-01', hasta: '2026-10-14' });
  });

  it('todo: sin límites', () => {
    expect(rangoDePreset('todo')).toEqual(RANGO_TODO);
  });
});

describe('etiquetaRango', () => {
  it('muestra el atajo o el rango personalizado', () => {
    expect(etiquetaRango(RANGO_TODO)).toBe('Fechas');
    expect(etiquetaRango({ preset: 'semana', desde: '', hasta: '' })).toBe('Esta semana');
    expect(etiquetaRango({ preset: 'personalizado', desde: '2026-10-01', hasta: '2026-10-14' })).toBe('01/10 – 14/10');
    expect(etiquetaRango({ preset: 'personalizado', desde: '2026-10-01', hasta: '' })).toBe('Desde 01/10');
    expect(etiquetaRango({ preset: 'personalizado', desde: '', hasta: '' })).toBe('Personalizado');
  });
});

describe('FiltroFecha', () => {
  const Harness: React.FC<{ onRango: (r: RangoFecha) => void }> = ({ onRango }) => {
    const [rango, setRango] = useState<RangoFecha>(RANGO_TODO);
    return (
      <FiltroFecha
        value={rango}
        onChange={(r) => {
          setRango(r);
          onRango(r);
        }}
      />
    );
  };

  it('abre el panel, aplica un atajo y lo refleja en el botón', () => {
    let ultimo: RangoFecha = RANGO_TODO;
    render(<Harness onRango={(r) => (ultimo = r)} />);

    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Filtrar por fecha' }));
    fireEvent.click(screen.getByRole('button', { name: 'Hoy' }));

    expect(ultimo.preset).toBe('hoy');
    expect(ultimo.desde).toBe(ultimo.hasta);
    expect(screen.getByRole('button', { name: 'Hoy' }).getAttribute('aria-pressed')).toBe('true');
  });

  it('Personalizado muestra los campos Desde y Hasta y los aplica', () => {
    let ultimo: RangoFecha = RANGO_TODO;
    render(<Harness onRango={(r) => (ultimo = r)} />);

    fireEvent.click(screen.getByRole('button', { name: 'Filtrar por fecha' }));
    expect(screen.queryByLabelText('Desde')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Personalizado' }));

    fireEvent.change(screen.getByLabelText('Desde'), { target: { value: '2026-10-01' } });
    fireEvent.change(screen.getByLabelText('Hasta'), { target: { value: '2026-10-10' } });

    expect(ultimo).toEqual({ preset: 'personalizado', desde: '2026-10-01', hasta: '2026-10-10' });
  });

  it('se cierra con Escape y "Todas" quita el filtro', () => {
    let ultimo: RangoFecha = RANGO_TODO;
    render(<Harness onRango={(r) => (ultimo = r)} />);

    fireEvent.click(screen.getByRole('button', { name: 'Filtrar por fecha' }));
    fireEvent.click(screen.getByRole('button', { name: 'Este mes' }));
    fireEvent.click(screen.getByRole('button', { name: 'Todas' }));
    expect(ultimo).toEqual(RANGO_TODO);

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
