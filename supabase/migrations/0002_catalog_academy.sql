-- SBM TECH · Fase 1B
-- Catálogo comercial, precios, SBM Academy, inscripciones, avance y certificados.
-- Requiere haber aplicado 0001_profiles_roles.sql.
-- Ejecutar en Supabase → SQL Editor o con Supabase CLI.
-- No contiene claves ni datos secretos.

-- Tipos ---------------------------------------------------------------------

do $$
begin
  create type public.sale_mode as enum (
    'free',
    'quote',
    'fixed',
    'subscription',
    'course',
    'event_package'
  );
exception
  when duplicate_object then null;
end $$;

do $$
begin
  create type public.product_status as enum ('draft', 'published', 'archived');
exception
  when duplicate_object then null;
end $$;

do $$
begin
  create type public.enrollment_status as enum (
    'pending',
    'active',
    'completed',
    'cancelled',
    'expired'
  );
exception
  when duplicate_object then null;
end $$;

do $$
begin
  create type public.progress_status as enum ('not_started', 'in_progress', 'completed');
exception
  when duplicate_object then null;
end $$;

do $$
begin
  create type public.certificate_status as enum ('issued', 'revoked');
exception
  when duplicate_object then null;
end $$;

-- Catálogo ------------------------------------------------------------------

create table if not exists public.product_lines (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null default '',
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint product_lines_slug_format check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  constraint product_lines_name_length check (char_length(name) between 1 and 120)
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  line_id uuid not null references public.product_lines(id) on delete restrict,
  slug text not null unique,
  name text not null,
  summary text not null default '',
  description text not null default '',
  sale_mode public.sale_mode not null default 'quote',
  status public.product_status not null default 'draft',
  requires_quote boolean not null default false,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint products_slug_format check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  constraint products_name_length check (char_length(name) between 1 and 160)
);

create index if not exists products_line_id_idx on public.products (line_id);
create index if not exists products_status_idx on public.products (status);

create table if not exists public.product_prices (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  currency char(3) not null default 'PEN',
  gross_amount_cents bigint not null,
  igv_rate numeric(5, 4) not null default 0.1800,
  price_includes_igv boolean not null default true,
  valid_from timestamptz not null default now(),
  valid_to timestamptz,
  created_at timestamptz not null default now(),
  constraint product_prices_currency_length check (char_length(currency) = 3),
  constraint product_prices_amount_positive check (gross_amount_cents > 0),
  constraint product_prices_igv_rate_range check (igv_rate >= 0 and igv_rate <= 1),
  constraint product_prices_valid_range check (valid_to is null or valid_to > valid_from)
);

create index if not exists product_prices_product_id_idx on public.product_prices (product_id);
create index if not exists product_prices_valid_range_idx on public.product_prices (valid_from, valid_to);

create table if not exists public.product_media (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  storage_path text not null,
  alt_text text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists product_media_product_id_idx on public.product_media (product_id);

create table if not exists public.service_requests (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.products(id) on delete set null,
  user_id uuid references auth.users(id) on delete set null,
  name text not null,
  email text not null,
  phone text,
  message text not null,
  status text not null default 'new',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint service_requests_name_length check (char_length(name) between 1 and 120),
  constraint service_requests_email_length check (char_length(email) between 3 and 254),
  constraint service_requests_email_format check (position('@' in email) > 1),
  constraint service_requests_phone_length check (phone is null or char_length(phone) <= 30),
  constraint service_requests_message_length check (char_length(message) between 1 and 4000),
  constraint service_requests_status_values check (status in ('new', 'contacted', 'quoted', 'closed', 'spam'))
);

create index if not exists service_requests_status_idx on public.service_requests (status, created_at desc);

-- SBM Academy ---------------------------------------------------------------

create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null unique references public.products(id) on delete cascade,
  level text not null default 'Básico',
  hours integer not null default 0,
  requirements text not null default '',
  learning_outcomes jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint courses_hours_nonnegative check (hours >= 0),
  constraint courses_outcomes_array check (jsonb_typeof(learning_outcomes) = 'array')
);

create table if not exists public.course_modules (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null,
  description text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  constraint course_modules_title_length check (char_length(title) between 1 and 160)
);

create index if not exists course_modules_course_id_idx on public.course_modules (course_id, sort_order);

create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  module_id uuid not null references public.course_modules(id) on delete cascade,
  title text not null,
  content text not null default '',
  video_provider text,
  video_ref text,
  duration_minutes integer not null default 0,
  sort_order integer not null default 0,
  is_preview boolean not null default false,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint lessons_title_length check (char_length(title) between 1 and 160),
  constraint lessons_duration_nonnegative check (duration_minutes >= 0)
);

create index if not exists lessons_module_id_idx on public.lessons (module_id, sort_order);

create table if not exists public.lesson_resources (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  storage_path text not null,
  title text not null,
  resource_type text not null default 'file',
  created_at timestamptz not null default now(),
  constraint lesson_resources_type_values check (resource_type in ('file', 'link', 'template', 'video'))
);

create table if not exists public.enrollments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete restrict,
  order_id uuid,
  status public.enrollment_status not null default 'pending',
  started_at timestamptz,
  completed_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, course_id),
  constraint enrollments_completion_order check (
    completed_at is null or started_at is null or completed_at >= started_at
  )
);

create index if not exists enrollments_user_id_idx on public.enrollments (user_id, status);
create index if not exists enrollments_course_id_idx on public.enrollments (course_id, status);

create table if not exists public.lesson_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  status public.progress_status not null default 'in_progress',
  seconds_watched integer not null default 0,
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (user_id, lesson_id),
  constraint lesson_progress_seconds_nonnegative check (seconds_watched >= 0)
);

create index if not exists lesson_progress_user_id_idx on public.lesson_progress (user_id);

create table if not exists public.certificates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete restrict,
  course_id uuid not null references public.courses(id) on delete restrict,
  code text not null unique,
  level text not null default '',
  hours integer not null default 0,
  issued_at timestamptz not null default now(),
  pdf_path text,
  status public.certificate_status not null default 'issued',
  signer_name text not null default 'Joseph Eduardo Huatuco Buendia',
  signer_title text not null default 'Titular-Gerente',
  revoked_at timestamptz,
  revoked_reason text,
  created_at timestamptz not null default now(),
  constraint certificates_code_format check (code ~ '^[A-Z0-9-]{8,64}$'),
  constraint certificates_hours_nonnegative check (hours >= 0)
);

create index if not exists certificates_user_id_idx on public.certificates (user_id);
create index if not exists certificates_course_id_idx on public.certificates (course_id);

create table if not exists public.certificate_verifications (
  id bigint generated by default as identity primary key,
  code text not null,
  certificate_id uuid references public.certificates(id) on delete set null,
  verified_at timestamptz not null default now(),
  ip_hash text
);

create index if not exists certificate_verifications_code_idx on public.certificate_verifications (code, verified_at desc);

-- Actualización de updated_at para las tablas nuevas ------------------------

drop trigger if exists product_lines_set_updated_at on public.product_lines;
create trigger product_lines_set_updated_at
before update on public.product_lines
for each row execute function public.set_updated_at();

drop trigger if exists products_set_updated_at on public.products;
create trigger products_set_updated_at
before update on public.products
for each row execute function public.set_updated_at();

drop trigger if exists service_requests_set_updated_at on public.service_requests;
create trigger service_requests_set_updated_at
before update on public.service_requests
for each row execute function public.set_updated_at();

drop trigger if exists courses_set_updated_at on public.courses;
create trigger courses_set_updated_at
before update on public.courses
for each row execute function public.set_updated_at();

drop trigger if exists lessons_set_updated_at on public.lessons;
create trigger lessons_set_updated_at
before update on public.lessons
for each row execute function public.set_updated_at();

drop trigger if exists enrollments_set_updated_at on public.enrollments;
create trigger enrollments_set_updated_at
before update on public.enrollments
for each row execute function public.set_updated_at();

drop trigger if exists lesson_progress_set_updated_at on public.lesson_progress;
create trigger lesson_progress_set_updated_at
before update on public.lesson_progress
for each row execute function public.set_updated_at();

-- Funciones auxiliares -------------------------------------------------------

-- Desglose de IGV para precios que ya incluyen el impuesto.
create or replace function public.igv_breakdown(
  p_gross_cents bigint,
  p_igv_rate numeric default 0.18
)
returns table (net_cents bigint, igv_cents bigint)
language sql
immutable
as $$
  select
    round(p_gross_cents / (1 + p_igv_rate))::bigint as net_cents,
    p_gross_cents - round(p_gross_cents / (1 + p_igv_rate))::bigint as igv_cents;
$$;

-- Permisos por usuario para uso desde backend (no exponer a anon/authenticated).
create or replace function public.has_permission(
  target_user_id uuid,
  required_permission text
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles ur
    join public.role_permissions rp on rp.role = ur.role
    where ur.user_id = target_user_id
      and rp.permission = required_permission
  );
$$;

-- Curso publicado (su producto está publicado).
create or replace function public.course_is_published(target_course_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.courses c
    join public.products p on p.id = c.product_id
    where c.id = target_course_id
      and p.status = 'published'
  );
$$;

-- Inscripción activa o completada y vigente para el usuario actual.
create or replace function public.has_course_access(target_course_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.enrollments e
    where e.user_id = auth.uid()
      and e.course_id = target_course_id
      and e.status in ('active', 'completed')
      and (e.expires_at is null or e.expires_at > now())
  );
$$;

create or replace function public.lesson_course_id(target_lesson_id uuid)
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select m.course_id
  from public.lessons l
  join public.course_modules m on m.id = l.module_id
  where l.id = target_lesson_id;
$$;

-- Lección visible públicamente como vista previa.
create or replace function public.is_lesson_public(target_lesson_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.lessons l
    join public.course_modules m on m.id = l.module_id
    where l.id = target_lesson_id
      and l.is_published = true
      and l.is_preview = true
      and public.course_is_published(m.course_id)
  );
$$;

-- Lección publicada accesible para el usuario inscrito.
create or replace function public.can_access_lesson(target_lesson_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.lessons l
    join public.course_modules m on m.id = l.module_id
    where l.id = target_lesson_id
      and l.is_published = true
      and public.has_course_access(m.course_id)
  );
$$;

-- Verificación pública de certificados: devuelve datos mínimos y registra la consulta.
create or replace function public.verify_certificate(p_code text)
returns table (
  code text,
  holder_name text,
  course_name text,
  level text,
  hours integer,
  issued_at timestamptz,
  status public.certificate_status
)
language plpgsql
security definer
set search_path = public
as $$
declare
  cert record;
begin
  select
    c.id as certificate_id,
    c.code,
    p.full_name as holder_name,
    pr.name as course_name,
    c.level,
    c.hours,
    c.issued_at,
    c.status
  into cert
  from public.certificates c
  join public.courses co on co.id = c.course_id
  join public.products pr on pr.id = co.product_id
  join public.profiles p on p.id = c.user_id
  where c.code = p_code;

  if not found then
    return;
  end if;

  insert into public.certificate_verifications (code, certificate_id)
  values (cert.code, cert.certificate_id);

  return query
  select cert.code, cert.holder_name, cert.course_name, cert.level, cert.hours, cert.issued_at, cert.status;
end;
$$;

-- Row Level Security --------------------------------------------------------

alter table public.product_lines enable row level security;
alter table public.products enable row level security;
alter table public.product_prices enable row level security;
alter table public.product_media enable row level security;
alter table public.service_requests enable row level security;
alter table public.courses enable row level security;
alter table public.course_modules enable row level security;
alter table public.lessons enable row level security;
alter table public.lesson_resources enable row level security;
alter table public.enrollments enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.certificates enable row level security;
alter table public.certificate_verifications enable row level security;

-- Líneas
drop policy if exists "product_lines_public_read" on public.product_lines;
create policy "product_lines_public_read"
on public.product_lines for select
to anon, authenticated
using (is_active = true);

drop policy if exists "product_lines_admin_read" on public.product_lines;
create policy "product_lines_admin_read"
on public.product_lines for select
to authenticated
using (public.is_admin() or public.has_permission('admin.products.read'));

drop policy if exists "product_lines_admin_write" on public.product_lines;
create policy "product_lines_admin_write"
on public.product_lines for all
to authenticated
using (public.has_permission('admin.products.write'))
with check (public.has_permission('admin.products.write'));

-- Productos
drop policy if exists "products_public_read" on public.products;
create policy "products_public_read"
on public.products for select
to anon, authenticated
using (status = 'published');

drop policy if exists "products_admin_read" on public.products;
create policy "products_admin_read"
on public.products for select
to authenticated
using (public.is_admin() or public.has_permission('admin.products.read'));

drop policy if exists "products_admin_write" on public.products;
create policy "products_admin_write"
on public.products for all
to authenticated
using (public.has_permission('admin.products.write'))
with check (public.has_permission('admin.products.write'));

-- Precios
drop policy if exists "product_prices_public_read" on public.product_prices;
create policy "product_prices_public_read"
on public.product_prices for select
to anon, authenticated
using (
  valid_from <= now()
  and (valid_to is null or valid_to > now())
  and exists (
    select 1 from public.products p
    where p.id = product_id and p.status = 'published'
  )
);

drop policy if exists "product_prices_admin_read" on public.product_prices;
create policy "product_prices_admin_read"
on public.product_prices for select
to authenticated
using (public.is_admin() or public.has_permission('admin.products.read'));

drop policy if exists "product_prices_admin_write" on public.product_prices;
create policy "product_prices_admin_write"
on public.product_prices for all
to authenticated
using (public.has_permission('admin.products.write'))
with check (public.has_permission('admin.products.write'));

-- Medios
drop policy if exists "product_media_public_read" on public.product_media;
create policy "product_media_public_read"
on public.product_media for select
to anon, authenticated
using (
  exists (
    select 1 from public.products p
    where p.id = product_id and p.status = 'published'
  )
);

drop policy if exists "product_media_admin_read" on public.product_media;
create policy "product_media_admin_read"
on public.product_media for select
to authenticated
using (public.is_admin() or public.has_permission('admin.products.read'));

drop policy if exists "product_media_admin_write" on public.product_media;
create policy "product_media_admin_write"
on public.product_media for all
to authenticated
using (public.has_permission('admin.products.write'))
with check (public.has_permission('admin.products.write'));

-- Solicitudes de servicio
drop policy if exists "service_requests_insert_own" on public.service_requests;
create policy "service_requests_insert_own"
on public.service_requests for insert
to authenticated
with check (user_id = auth.uid());

drop policy if exists "service_requests_admin_read" on public.service_requests;
create policy "service_requests_admin_read"
on public.service_requests for select
to authenticated
using (
  public.is_admin()
  or public.has_permission('admin.products.read')
  or public.has_permission('admin.complaints.read')
);

drop policy if exists "service_requests_admin_update" on public.service_requests;
create policy "service_requests_admin_update"
on public.service_requests for update
to authenticated
using (
  public.is_admin()
  or public.has_permission('admin.products.write')
  or public.has_role('soporte')
)
with check (
  public.is_admin()
  or public.has_permission('admin.products.write')
  or public.has_role('soporte')
);

-- Cursos y módulos
drop policy if exists "courses_public_read" on public.courses;
create policy "courses_public_read"
on public.courses for select
to anon, authenticated
using (
  public.course_is_published(id)
  or public.has_course_access(id)
  or public.is_admin()
  or public.has_permission('admin.courses.read')
  or public.has_permission('admin.products.read')
);

drop policy if exists "courses_admin_write" on public.courses;
create policy "courses_admin_write"
on public.courses for all
to authenticated
using (
  public.has_permission('admin.courses.write')
  or public.has_permission('admin.products.write')
)
with check (
  public.has_permission('admin.courses.write')
  or public.has_permission('admin.products.write')
);

drop policy if exists "course_modules_read" on public.course_modules;
create policy "course_modules_read"
on public.course_modules for select
to anon, authenticated
using (
  public.course_is_published(course_id)
  or public.has_course_access(course_id)
  or public.is_admin()
  or public.has_permission('admin.courses.read')
  or public.has_permission('admin.products.read')
);

drop policy if exists "course_modules_admin_write" on public.course_modules;
create policy "course_modules_admin_write"
on public.course_modules for all
to authenticated
using (
  public.has_permission('admin.courses.write')
  or public.has_permission('admin.products.write')
)
with check (
  public.has_permission('admin.courses.write')
  or public.has_permission('admin.products.write')
);

-- Lecciones y recursos
drop policy if exists "lessons_read" on public.lessons;
create policy "lessons_read"
on public.lessons for select
to anon, authenticated
using (
  public.is_lesson_public(id)
  or public.can_access_lesson(id)
  or public.is_admin()
  or public.has_permission('admin.courses.read')
);

drop policy if exists "lessons_admin_write" on public.lessons;
create policy "lessons_admin_write"
on public.lessons for all
to authenticated
using (
  public.has_permission('admin.courses.write')
  or public.has_permission('admin.products.write')
)
with check (
  public.has_permission('admin.courses.write')
  or public.has_permission('admin.products.write')
);

drop policy if exists "lesson_resources_read" on public.lesson_resources;
create policy "lesson_resources_read"
on public.lesson_resources for select
to anon, authenticated
using (
  public.is_lesson_public(lesson_id)
  or public.can_access_lesson(lesson_id)
  or public.is_admin()
  or public.has_permission('admin.courses.read')
);

drop policy if exists "lesson_resources_admin_write" on public.lesson_resources;
create policy "lesson_resources_admin_write"
on public.lesson_resources for all
to authenticated
using (
  public.has_permission('admin.courses.write')
  or public.has_permission('admin.products.write')
)
with check (
  public.has_permission('admin.courses.write')
  or public.has_permission('admin.products.write')
);

-- Inscripciones
drop policy if exists "enrollments_select_own" on public.enrollments;
create policy "enrollments_select_own"
on public.enrollments for select
to authenticated
using (user_id = auth.uid());

drop policy if exists "enrollments_admin_read" on public.enrollments;
create policy "enrollments_admin_read"
on public.enrollments for select
to authenticated
using (
  public.is_admin()
  or public.has_permission('admin.courses.read')
  or public.has_role('soporte')
);

drop policy if exists "enrollments_admin_write" on public.enrollments;
create policy "enrollments_admin_write"
on public.enrollments for all
to authenticated
using (
  public.has_permission('admin.courses.write')
  or public.has_permission('admin.products.write')
)
with check (
  public.has_permission('admin.courses.write')
  or public.has_permission('admin.products.write')
);

-- Progreso
drop policy if exists "lesson_progress_own" on public.lesson_progress;
create policy "lesson_progress_own"
on public.lesson_progress for all
to authenticated
using (
  user_id = auth.uid()
  and public.can_access_lesson(lesson_id)
)
with check (
  user_id = auth.uid()
  and public.can_access_lesson(lesson_id)
);

drop policy if exists "lesson_progress_admin_read" on public.lesson_progress;
create policy "lesson_progress_admin_read"
on public.lesson_progress for select
to authenticated
using (
  public.is_admin()
  or public.has_permission('admin.courses.read')
  or public.has_role('soporte')
);

-- Certificados
drop policy if exists "certificates_select_own" on public.certificates;
create policy "certificates_select_own"
on public.certificates for select
to authenticated
using (user_id = auth.uid());

drop policy if exists "certificates_admin_access" on public.certificates;
create policy "certificates_admin_access"
on public.certificates for all
to authenticated
using (
  public.has_permission('admin.courses.write')
  or public.has_permission('admin.products.write')
)
with check (
  public.has_permission('admin.courses.write')
  or public.has_permission('admin.products.write')
);

-- Permisos de tablas --------------------------------------------------------

revoke all on public.product_lines from anon, authenticated;
revoke all on public.products from anon, authenticated;
revoke all on public.product_prices from anon, authenticated;
revoke all on public.product_media from anon, authenticated;
revoke all on public.service_requests from anon, authenticated;
revoke all on public.courses from anon, authenticated;
revoke all on public.course_modules from anon, authenticated;
revoke all on public.lessons from anon, authenticated;
revoke all on public.lesson_resources from anon, authenticated;
revoke all on public.enrollments from anon, authenticated;
revoke all on public.lesson_progress from anon, authenticated;
revoke all on public.certificates from anon, authenticated;
revoke all on public.certificate_verifications from anon, authenticated;

grant select on public.product_lines to anon, authenticated;
grant select on public.products to anon, authenticated;
grant select on public.product_prices to anon, authenticated;
grant select on public.product_media to anon, authenticated;
grant select on public.courses to anon, authenticated;
grant select on public.course_modules to anon, authenticated;
grant select on public.lessons to anon, authenticated;
grant select on public.lesson_resources to anon, authenticated;

grant insert, update, delete on public.product_lines to authenticated;
grant insert, update, delete on public.products to authenticated;
grant insert, update, delete on public.product_prices to authenticated;
grant insert, update, delete on public.product_media to authenticated;
grant insert, update, delete on public.courses to authenticated;
grant insert, update, delete on public.course_modules to authenticated;
grant insert, update, delete on public.lessons to authenticated;
grant insert, update, delete on public.lesson_resources to authenticated;

grant select, insert, update on public.service_requests to authenticated;
grant select, insert, update, delete on public.enrollments to authenticated;
grant select, insert, update, delete on public.lesson_progress to authenticated;
grant select, insert, update, delete on public.certificates to authenticated;

grant all on public.product_lines to service_role;
grant all on public.products to service_role;
grant all on public.product_prices to service_role;
grant all on public.product_media to service_role;
grant all on public.service_requests to service_role;
grant all on public.courses to service_role;
grant all on public.course_modules to service_role;
grant all on public.lessons to service_role;
grant all on public.lesson_resources to service_role;
grant all on public.enrollments to service_role;
grant all on public.lesson_progress to service_role;
grant all on public.certificates to service_role;
grant all on public.certificate_verifications to service_role;
grant usage, select on sequence public.certificate_verifications_id_seq to service_role;

-- Endurecimiento de funciones -------------------------------------------------

revoke all on function public.igv_breakdown(bigint, numeric) from public;
grant execute on function public.igv_breakdown(bigint, numeric) to authenticated, service_role;

revoke all on function public.has_permission(uuid, text) from public, anon, authenticated;
grant execute on function public.has_permission(uuid, text) to service_role;

revoke all on function public.course_is_published(uuid) from public;
grant execute on function public.course_is_published(uuid) to anon, authenticated;

revoke all on function public.has_course_access(uuid) from public;
grant execute on function public.has_course_access(uuid) to anon, authenticated;

revoke all on function public.lesson_course_id(uuid) from public, anon, authenticated;
revoke all on function public.is_lesson_public(uuid) from public;
grant execute on function public.is_lesson_public(uuid) to anon, authenticated;

revoke all on function public.can_access_lesson(uuid) from public;
grant execute on function public.can_access_lesson(uuid) to anon, authenticated;

revoke all on function public.verify_certificate(text) from public;
grant execute on function public.verify_certificate(text) to anon, authenticated;

-- Datos iniciales: líneas comerciales ---------------------------------------

insert into public.product_lines (slug, name, description, sort_order, is_active) values
  ('sbm-moments', 'SBM Moments', 'Experiencias digitales personalizadas para parejas, familias y personas importantes.', 1, true),
  ('sbm-invitations', 'SBM Invitations', 'Invitaciones virtuales interactivas para matrimonios, quinceañeros, promociones y eventos.', 2, true),
  ('sbm-business-tools', 'SBM Business Tools', 'Herramientas digitales para pequeños negocios y emprendimientos.', 3, true),
  ('sbm-web-solutions', 'SBM Web Solutions', 'Páginas web corporativas, landing pages, catálogos y tiendas virtuales.', 4, true),
  ('sbm-business-management', 'SBM Business Management', 'Sistemas integrales de gestión empresarial.', 5, true),
  ('sbm-access-control', 'SBM Access & Control', 'Control de acceso, membresías y registro de asistencia.', 6, true),
  ('sbm-academy', 'SBM Academy', 'Formación y capacitación tecnológica con certificados privados verificables.', 7, true),
  ('sbm-enterprise-solutions', 'SBM Enterprise Solutions', 'Ingeniería y desarrollo de soluciones a medida para organizaciones.', 8, true),
  ('sbm-it-services', 'SBM IT Services', 'Mantenimiento, diagnóstico de computadoras y soporte técnico.', 9, true),
  ('sbm-network-solutions', 'SBM Network Solutions', 'Redes informáticas, cableado estructurado, LAN y Wi-Fi.', 10, true),
  ('sbm-business-consulting', 'SBM Business Consulting', 'Diagnóstico tecnológico, análisis de procesos y transformación digital.', 11, true)
on conflict (slug) do nothing;

-- Datos iniciales: productos y servicios (borrador, sin precios publicados) ---

with seed(slug, line_slug, name, summary, sale_mode, requires_quote) as (
  values
    ('sbm-moments', 'sbm-moments', 'SBM Moments', 'Experiencias digitales personalizadas para recordar momentos especiales.', 'quote', true),
    ('sbm-invitations', 'sbm-invitations', 'SBM Invitations', 'Invitaciones virtuales interactivas con RSVP y recuerdos digitales.', 'event_package', true),
    ('sbm-business-tools', 'sbm-business-tools', 'SBM Business Tools', 'Herramientas digitales gratuitas y futuras funciones Pro para negocios.', 'free', false),
    ('sbm-web-solutions', 'sbm-web-solutions', 'SBM Web Solutions', 'Diseño y desarrollo de sitios web, landing pages y tiendas virtuales.', 'quote', true),
    ('sbm-business-management', 'sbm-business-management', 'SBM Business Management', 'Sistemas de gestión empresarial con módulos integrados.', 'quote', true),
    ('sbm-access-control', 'sbm-access-control', 'SBM Access & Control', 'Control de acceso, membresías y asistencia para organizaciones.', 'quote', true),
    ('sbm-enterprise-solutions', 'sbm-enterprise-solutions', 'SBM Enterprise Solutions', 'Software y automatización a medida para organizaciones.', 'quote', true),
    ('sbm-it-services', 'sbm-it-services', 'SBM IT Services', 'Mantenimiento, diagnóstico, instalación de software y soporte técnico.', 'quote', true),
    ('sbm-network-solutions', 'sbm-network-solutions', 'SBM Network Solutions', 'Redes informáticas, cableado estructurado, routers, switches y Wi-Fi.', 'quote', true),
    ('sbm-business-consulting', 'sbm-business-consulting', 'SBM Business Consulting', 'Consultoría tecnológica, análisis de procesos y transformación digital.', 'quote', true),
    ('excel-desde-cero', 'sbm-academy', 'Excel desde cero hasta intermedio', 'Curso inicial para dominar hojas de cálculo, fórmulas, tablas y reportes.', 'course', false),
    ('computacion-productividad-digital', 'sbm-academy', 'Computación y productividad digital', 'Curso básico de herramientas digitales para el trabajo y los estudios.', 'course', false),
    ('diseno-web-html-css', 'sbm-academy', 'Diseño web con HTML y CSS', 'Curso básico para crear páginas web responsivas desde cero.', 'course', false),
    ('python-fundamentos', 'sbm-academy', 'Fundamentos de programación con Python', 'Curso básico de lógica, programación y resolución de problemas con Python.', 'course', false)
)
insert into public.products (line_id, slug, name, summary, sale_mode, requires_quote, status)
select pl.id, s.slug, s.name, s.summary, s.sale_mode::public.sale_mode, s.requires_quote, 'draft'::public.product_status
from seed s
join public.product_lines pl on pl.slug = s.line_slug
on conflict (slug) do nothing;

-- Datos iniciales: cursos (sin contenido ni precios publicados) ---------------

with seed(product_slug, level, hours, requirements, outcomes) as (
  values
    ('excel-desde-cero', 'Básico–intermedio', 24, 'Computadora con Excel o alternativa compatible.', '["Crear y dar formato a hojas de cálculo","Usar fórmulas y funciones esenciales","Construir tablas y reportes básicos"]'::jsonb),
    ('computacion-productividad-digital', 'Básico', 20, 'Computadora o laptop con conexión a internet.', '["Gestionar archivos y carpetas","Usar herramientas ofimáticas y colaborativas","Aplicar buenas prácticas de productividad digital"]'::jsonb),
    ('diseno-web-html-css', 'Básico', 30, 'Computadora con editor de texto y navegador.', '["Estructurar páginas con HTML","Aplicar estilos con CSS","Publicar una página web responsiva"]'::jsonb),
    ('python-fundamentos', 'Básico', 30, 'Computadora con Python instalado.', '["Comprender variables, condiciones y bucles","Escribir funciones y manejar archivos","Resolver problemas básicos con Python"]'::jsonb)
)
insert into public.courses (product_id, level, hours, requirements, learning_outcomes)
select p.id, s.level, s.hours, s.requirements, s.outcomes
from seed s
join public.products p on p.slug = s.product_slug
on conflict (product_id) do nothing;

-- Precios -------------------------------------------------------------------
-- No se insertan precios: la propuesta comercial está pendiente de aprobación y
-- revisión contable. Cuando se apruebe, cargar con product_prices, por ejemplo:
--
-- insert into public.product_prices (product_id, gross_amount_cents)
-- select id, 7900 from public.products where slug = 'sbm-moments';
--
-- El importe se guarda en centavos y con IGV incluido. Para obtener el desglose:
-- select * from public.igv_breakdown(7900, 0.18);
