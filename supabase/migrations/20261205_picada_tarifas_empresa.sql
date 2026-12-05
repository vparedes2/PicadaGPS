-- Tarifas del Plan Empresa por cantidad de usuarios (US$ por usuario por mes; el último tramo sin tope) y descuento por pago anual.
alter table public.picada_config
  add column if not exists tarifas_empresa jsonb not null default '[{"hasta":10,"usd":5},{"hasta":25,"usd":4.5},{"hasta":50,"usd":4},{"hasta":null,"usd":3.5}]'::jsonb,
  add column if not exists empresa_descuento_anual numeric not null default 15;
