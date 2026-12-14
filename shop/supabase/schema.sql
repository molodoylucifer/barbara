-- ============ Расширения ============
create extension if not exists "pgcrypto";

-- ============ Утилита updated_at ============
create or replace function set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ============ products ============
create table public.products (
  id           uuid primary key default gen_random_uuid(),
  slug         text not null unique,
  name         text not null,
  description  text not null default '',          -- краткое описание
  composition  text not null default '',          -- состав
  price        numeric(10,2) not null check (price >= 0),  -- в рублях
  images       text[] not null default '{}',      -- публичные URL из Storage, первый = обложка
  -- остатки по размерам: {"S":3,"M":0,"L":5,"XL":2}
  sizes        jsonb not null default '{"S":0,"M":0,"L":0,"XL":0}'::jsonb,
  is_active    boolean not null default true,     -- false = скрыт с витрины
  is_featured  boolean not null default false,    -- «Топовая коллекция / на главную»
  sort_order   integer not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint sizes_is_object check (jsonb_typeof(sizes) = 'object')
);

create index products_active_sort_idx
  on public.products (sort_order, created_at desc) where is_active;
create index products_featured_idx
  on public.products (sort_order, created_at desc) where is_active and is_featured;

create trigger products_updated_at before update on public.products
  for each row execute function set_updated_at();

-- ============ orders ============
create type order_status as enum ('pending', 'paid', 'shipped');
create type delivery_method as enum ('cdek_pvz', 'courier');

create table public.orders (
  id                  uuid primary key default gen_random_uuid(),
  number              bigint generated always as identity unique,  -- человекочитаемый номер
  status              order_status not null default 'pending',

  customer_name       text not null,
  customer_phone      text not null,
  customer_email      text not null,              -- для чека 54-ФЗ

  delivery_method     delivery_method not null,
  delivery_city       text not null,
  delivery_address    text not null,              -- адрес / код и адрес ПВЗ СДЭК
  delivery_cost       numeric(10,2) not null default 0,

  total               numeric(10,2) not null check (total >= 0),   -- итог, ₽

  yookassa_payment_id text unique,                -- id платежа ЮKassa
  tracking_number     text,                       -- трек-номер
  paid_at             timestamptz,
  shipped_at          timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create index orders_status_created_idx on public.orders (status, created_at desc);
create index orders_created_idx        on public.orders (created_at desc);

create trigger orders_updated_at before update on public.orders
  for each row execute function set_updated_at();

-- ============ order_items ============
create table public.order_items (
  id            uuid primary key default gen_random_uuid(),
  order_id      uuid not null references public.orders(id) on delete cascade,
  product_id    uuid references public.products(id) on delete set null,
  product_name  text not null,                    -- снимок названия на момент заказа
  size          text not null check (size in ('S','M','L','XL')),
  quantity      integer not null check (quantity > 0),
  price         numeric(10,2) not null check (price >= 0)   -- цена за единицу на момент заказа
);

create index order_items_order_idx   on public.order_items (order_id);
create index order_items_product_idx on public.order_items (product_id);

-- ============ Функции (вызываются только сервером с service role) ============

-- Идемпотентный перевод pending → paid. Возвращает id заказа ТОЛЬКО при реальном
-- переходе; повторный webhook вернёт NULL, и Telegram повторно не отправится.
create or replace function public.mark_order_paid(p_payment_id text)
returns uuid
language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  update orders
     set status = 'paid', paid_at = now()
   where yookassa_payment_id = p_payment_id and status = 'pending'
   returning id into v_id;

  if v_id is not null then
    -- списание остатков
    update products p
       set sizes = jsonb_set(
             p.sizes, array[oi.size],
             to_jsonb(greatest(coalesce((p.sizes ->> oi.size)::int, 0) - oi.quantity, 0))
           )
      from order_items oi
     where oi.order_id = v_id and oi.product_id = p.id;
  end if;

  return v_id;
end $$;

revoke all on function public.mark_order_paid(text) from public, anon, authenticated;
grant execute on function public.mark_order_paid(text) to service_role;

-- ============ RLS ============
alter table public.products    enable row level security;
alter table public.orders      enable row level security;
alter table public.order_items enable row level security;

-- Витрина: любой может читать только активные товары.
create policy "products_public_read" on public.products
  for select to anon, authenticated
  using (is_active = true);

-- orders и order_items: политик для anon/authenticated НЕТ → доступ закрыт.
-- Все операции идут через сервер с SUPABASE_SERVICE_ROLE_KEY (он обходит RLS).
-- Запись в products тоже только через service role (админка).

-- ============ Storage ============
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('products', 'products', true, 5242880,
        array['image/jpeg','image/png','image/webp','image/avif'])
on conflict (id) do nothing;

-- Публичное чтение фото. Загрузка/удаление — только service role (политик на запись нет).
create policy "products_images_public_read" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'products');
