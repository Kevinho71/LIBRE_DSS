-- Migración 0003: calendario de pedido y variabilidad del lead time por vínculo producto-proveedor.
-- intervalo_pedido_dias: el proveedor solo toma pedidos cada R días (p. ej. preventista semanal = 7).
--   Con este dato el motor usa revisión periódica (protege R + L) en lugar del ROP continuo.
-- lead_time_max_dias: lo más que suele tardar el proveedor; con lead_time_dias (lo mínimo) el motor
--   estima la variabilidad del lead time e incluye ese riesgo en el stock de seguridad.
-- Ambas son opcionales (NULL = comportamiento anterior).

ALTER TABLE "producto_proveedor"
  ADD COLUMN IF NOT EXISTS "intervalo_pedido_dias" integer;

ALTER TABLE "producto_proveedor"
  ADD COLUMN IF NOT EXISTS "lead_time_max_dias" integer;
