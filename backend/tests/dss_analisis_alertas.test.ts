import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { generarAnalisisGeneralBase, resumirAlertas } from '../src/engine/explicador';
import { dssService } from '../src/modules/dss/dss.service';
import * as explicadorIa from '../src/modules/dss/dss.explicador';
import { env } from '../src/shared/utils/env';

const alertas = [
  { nombre: 'Máscara de pestañas', categoriaAbc: 'A' as const, posicionInventario: 0, eoqSugerido: 179 },
  { nombre: 'Labial mate', categoriaAbc: 'A' as const, posicionInventario: 4, eoqSugerido: 60.4 },
  { nombre: 'Protector solar', categoriaAbc: 'B' as const, posicionInventario: 9, eoqSugerido: 40 },
  { nombre: 'Esponja', categoriaAbc: 'C' as const, posicionInventario: 2, eoqSugerido: 10 },
  { nombre: 'Crema', categoriaAbc: 'C' as const, posicionInventario: 3, eoqSugerido: 10 },
  { nombre: 'Peine', categoriaAbc: 'C' as const, posicionInventario: 1, eoqSugerido: 10 },
];

describe('Análisis general de alertas (motor puro)', () => {
  it('resume por clase, agotados y unidades, y limita los prioritarios a 5', () => {
    const r = resumirAlertas(alertas);
    expect(r.total).toBe(6);
    expect(r.porClase).toEqual({ A: 2, B: 1, C: 3 });
    expect(r.agotados).toBe(1);
    expect(r.unidadesSugeridas).toBe(309);
    expect(r.prioritarios).toHaveLength(5);
  });

  it('redacta un texto base con urgentes y total sugerido', () => {
    const t = generarAnalisisGeneralBase(resumirAlertas(alertas));
    expect(t).toContain('6 productos necesitan reponerse');
    expect(t).toContain('2 de clase A');
    expect(t).toContain('1 ya se agotaron');
    expect(t).toContain('Máscara de pestañas (pedir 179)');
    expect(t).toContain('309 unidades');
  });

  it('usa singular con una alerta y omite clases vacías y agotados', () => {
    const t = generarAnalisisGeneralBase(
      resumirAlertas([{ nombre: 'Peine', categoriaAbc: 'B', posicionInventario: 3, eoqSugerido: 8 }])
    );
    expect(t).toContain('1 producto necesita reponerse');
    expect(t).not.toContain('clase A');
    expect(t).not.toContain('se agotaron');
  });

  it('informa cuando no hay alertas', () => {
    expect(generarAnalisisGeneralBase(resumirAlertas([]))).toContain('ningún producto necesita reponerse');
  });
});

describe('dssService.analizarAlertas', () => {
  const panel = (n: number) => ({
    totalAlertas: n,
    porCriticidad: [],
    alertas: alertas.slice(0, n).map((a, i) => ({
      productoId: `p${i}`,
      sku: null,
      nombre: a.nombre,
      categoriaAbc: a.categoriaAbc,
      stockActual: a.posicionInventario,
      enTransito: 0,
      posicionInventario: a.posicionInventario,
      ropCalculado: 20,
      stockSeguridad: 5,
      eoqSugerido: a.eoqSugerido,
      deficit: 20,
    })),
  });

  const keyOriginal = env.GEMINI_API_KEY;
  beforeEach(() => {
    vi.restoreAllMocks();
    (env as any).GEMINI_API_KEY = 'key';
  });
  afterEach(() => {
    (env as any).GEMINI_API_KEY = keyOriginal;
  });

  it('usa la IA cuando hay alertas y API key', async () => {
    vi.spyOn(dssService, 'obtenerAlertas').mockResolvedValue(panel(3));
    vi.spyOn(explicadorIa, 'enriquecerAnalisisConIA').mockResolvedValue('Análisis con IA');

    const r = await dssService.analizarAlertas('emp');
    expect(r).toEqual({ totalAlertas: 3, analisis: 'Análisis con IA', fuente: 'gemini' });
  });

  it('cae a la plantilla si la IA falla', async () => {
    vi.spyOn(dssService, 'obtenerAlertas').mockResolvedValue(panel(3));
    vi.spyOn(explicadorIa, 'enriquecerAnalisisConIA').mockRejectedValue(new Error('cuota'));

    const r = await dssService.analizarAlertas('emp');
    expect(r.fuente).toBe('plantilla');
    expect(r.analisis).toContain('3 productos necesitan reponerse');
  });

  it('no llama a la IA si no hay alertas', async () => {
    vi.spyOn(dssService, 'obtenerAlertas').mockResolvedValue(panel(0));
    const ia = vi.spyOn(explicadorIa, 'enriquecerAnalisisConIA');

    const r = await dssService.analizarAlertas('emp');
    expect(ia).not.toHaveBeenCalled();
    expect(r.totalAlertas).toBe(0);
    expect(r.fuente).toBe('plantilla');
  });
});
