import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { dssApi } from '@/api/dss.api';
import type {
  AnalisisAlertasResponse,
  ExplicacionAlertaResponse,
  PanelAlertas,
  PanelRevisionPeriodica,
  ResultadoRecalculoCompleto,
  ResultadoRecalculoEoqRop,
} from '@libredss/shared';

const ALERTAS_STALE_TIME = 30_000;

/** Clave raíz de las consultas del motor EOQ/ROP para invalidarlas tras recalcular. */
export const ALERTAS_QUERY_KEY = ['dss', 'alertas'] as const;

/** Panel de alertas de reabastecimiento priorizadas por criticidad ABC (HU-22). */
export function useAlertasReabastecimiento() {
  return useQuery<PanelAlertas>({
    queryKey: ALERTAS_QUERY_KEY,
    queryFn: () => dssApi.obtenerAlertas(),
    staleTime: ALERTAS_STALE_TIME,
  });
}

/** Recalcula EOQ/ROP en el backend e invalida el panel de alertas (HU-19, HU-20). */
export function useRecalcularEoqRop() {
  const queryClient = useQueryClient();
  return useMutation<ResultadoRecalculoEoqRop, unknown, void>({
    mutationFn: () => dssApi.recalcularEoqRop(),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ALERTAS_QUERY_KEY });
    },
  });
}

/** Clave de las sugerencias de revisión periódica (Sistema P). */
export const REVISION_PERIODICA_QUERY_KEY = ['dss', 'alertas-revision-periodica'] as const;

/** Pedido sugerido q = T − posición para los productos del Sistema P. */
export function useRevisionPeriodica() {
  return useQuery<PanelRevisionPeriodica>({
    queryKey: REVISION_PERIODICA_QUERY_KEY,
    queryFn: () => dssApi.obtenerRevisionPeriodica(),
    staleTime: ALERTAS_STALE_TIME,
  });
}

/**
 * Recalcula ABC → EOQ/ROP → sistemas P/Q en orden y refresca todo lo que depende del motor
 * (alertas, clasificación, políticas y sugerencias). Es la secuencia del trabajo nocturno.
 */
export function useRecalcularTodo() {
  const queryClient = useQueryClient();
  return useMutation<ResultadoRecalculoCompleto, unknown, void>({
    mutationFn: () => dssApi.recalcularTodo(),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['dss'] });
    },
  });
}

/** Explicación en lenguaje natural de una alerta de reabastecimiento (HU-34). */
export function useExplicarAlerta() {
  return useMutation<ExplicacionAlertaResponse, unknown, string>({
    mutationFn: (productoId) => dssApi.explicarAlerta(productoId),
  });
}

/** Análisis general en lenguaje simple de todas las alertas de reabastecimiento. */
export function useAnalizarAlertas() {
  return useMutation<AnalisisAlertasResponse, unknown, void>({
    mutationFn: () => dssApi.analizarAlertas(),
  });
}
