-- СДЭК: выполнить один раз в Supabase → SQL Editor
alter table public.orders
  add column if not exists delivery_point_code text,   -- код пункта выдачи СДЭК
  add column if not exists cdek_order_uuid     text,   -- id заказа в СДЭК
  add column if not exists cdek_number         text;   -- номер накладной СДЭК
