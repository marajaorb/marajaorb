create extension if not exists pgcrypto;

create type public.task_status as enum ('pending', 'in_progress', 'done', 'review', 'blocked');
create type public.task_priority as enum ('low', 'medium', 'high', 'urgent');
create type public.project_type as enum ('checklist', 'rotina', 'assistencia', 'estoque', 'vendas', 'financeiro', 'sistema', 'custom');
create type public.related_type as enum ('project', 'node', 'daily_task');

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, name)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'name', split_part(coalesce(new.email, ''), '@', 1))
  )
  on conflict (id) do nothing;

  insert into public.user_settings (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  name text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.user_settings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  view_mode text not null default 'auto' check (view_mode in ('auto', 'mobile', 'desktop')),
  theme_mode text not null default 'system' check (theme_mode in ('light', 'dark', 'system')),
  density_mode text not null default 'comfortable' check (density_mode in ('comfortable', 'compact')),
  accent_color text not null default '#0f766e',
  confirm_before_delete boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text,
  icon text not null default 'FolderKanban',
  color text not null default '#0f766e',
  type public.project_type not null default 'custom',
  archived boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.nodes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  parent_id uuid references public.nodes(id) on delete cascade,
  title text not null,
  description text,
  notes text,
  status public.task_status not null default 'pending',
  priority public.task_priority not null default 'medium',
  due_date date,
  completed boolean not null default false,
  collapsed boolean not null default false,
  position integer not null default 0,
  layout_x numeric,
  layout_y numeric,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.node_check_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  node_id uuid not null references public.nodes(id) on delete cascade,
  title text not null,
  completed boolean not null default false,
  position integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.daily_boards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  title text not null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, date)
);

create table if not exists public.daily_columns (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  board_id uuid not null references public.daily_boards(id) on delete cascade,
  title text not null,
  icon text not null default 'ListTodo',
  color text not null default '#0f766e',
  position integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.daily_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  column_id uuid not null references public.daily_columns(id) on delete cascade,
  title text not null,
  notes text,
  completed boolean not null default false,
  status public.task_status not null default 'pending',
  priority public.task_priority not null default 'medium',
  scheduled_time time,
  position integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.attachments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  related_type public.related_type not null,
  related_id uuid not null,
  url text not null,
  file_name text not null,
  file_type text not null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_projects_user_updated on public.projects (user_id, updated_at desc);
create index if not exists idx_nodes_user_project on public.nodes (user_id, project_id);
create index if not exists idx_nodes_parent on public.nodes (parent_id);
create index if not exists idx_node_check_items_node on public.node_check_items (node_id);
create index if not exists idx_daily_boards_user_date on public.daily_boards (user_id, date desc);
create index if not exists idx_daily_columns_board on public.daily_columns (board_id);
create index if not exists idx_daily_tasks_column on public.daily_tasks (column_id);

create trigger trg_profiles_updated
before update on public.profiles
for each row
execute function public.set_updated_at();

create trigger trg_user_settings_updated
before update on public.user_settings
for each row
execute function public.set_updated_at();

create trigger trg_projects_updated
before update on public.projects
for each row
execute function public.set_updated_at();

create trigger trg_nodes_updated
before update on public.nodes
for each row
execute function public.set_updated_at();

create trigger trg_node_check_items_updated
before update on public.node_check_items
for each row
execute function public.set_updated_at();

create trigger trg_daily_boards_updated
before update on public.daily_boards
for each row
execute function public.set_updated_at();

create trigger trg_daily_columns_updated
before update on public.daily_columns
for each row
execute function public.set_updated_at();

create trigger trg_daily_tasks_updated
before update on public.daily_tasks
for each row
execute function public.set_updated_at();

create trigger trg_attachments_updated
before update on public.attachments
for each row
execute function public.set_updated_at();

create trigger on_auth_user_created
after insert on auth.users
for each row
execute procedure public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.user_settings enable row level security;
alter table public.projects enable row level security;
alter table public.nodes enable row level security;
alter table public.node_check_items enable row level security;
alter table public.daily_boards enable row level security;
alter table public.daily_columns enable row level security;
alter table public.daily_tasks enable row level security;
alter table public.attachments enable row level security;

create policy "profiles_select_own" on public.profiles
for select using (auth.uid() = id);

create policy "profiles_insert_own" on public.profiles
for insert with check (auth.uid() = id);

create policy "profiles_update_own" on public.profiles
for update using (auth.uid() = id) with check (auth.uid() = id);

create policy "settings_select_own" on public.user_settings
for select using (auth.uid() = user_id);

create policy "settings_insert_own" on public.user_settings
for insert with check (auth.uid() = user_id);

create policy "settings_update_own" on public.user_settings
for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "settings_delete_own" on public.user_settings
for delete using (auth.uid() = user_id);

create policy "projects_select_own" on public.projects
for select using (auth.uid() = user_id);

create policy "projects_insert_own" on public.projects
for insert with check (auth.uid() = user_id);

create policy "projects_update_own" on public.projects
for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "projects_delete_own" on public.projects
for delete using (auth.uid() = user_id);

create policy "nodes_select_own" on public.nodes
for select using (auth.uid() = user_id);

create policy "nodes_insert_own" on public.nodes
for insert with check (
  auth.uid() = user_id
  and exists (
    select 1 from public.projects p where p.id = project_id and p.user_id = auth.uid()
  )
);

create policy "nodes_update_own" on public.nodes
for update using (auth.uid() = user_id)
with check (
  auth.uid() = user_id
  and exists (
    select 1 from public.projects p where p.id = project_id and p.user_id = auth.uid()
  )
);

create policy "nodes_delete_own" on public.nodes
for delete using (auth.uid() = user_id);

create policy "node_check_items_select_own" on public.node_check_items
for select using (auth.uid() = user_id);

create policy "node_check_items_insert_own" on public.node_check_items
for insert with check (
  auth.uid() = user_id
  and exists (
    select 1 from public.nodes n where n.id = node_id and n.user_id = auth.uid()
  )
);

create policy "node_check_items_update_own" on public.node_check_items
for update using (auth.uid() = user_id)
with check (
  auth.uid() = user_id
  and exists (
    select 1 from public.nodes n where n.id = node_id and n.user_id = auth.uid()
  )
);

create policy "node_check_items_delete_own" on public.node_check_items
for delete using (auth.uid() = user_id);

create policy "daily_boards_select_own" on public.daily_boards
for select using (auth.uid() = user_id);

create policy "daily_boards_insert_own" on public.daily_boards
for insert with check (auth.uid() = user_id);

create policy "daily_boards_update_own" on public.daily_boards
for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "daily_boards_delete_own" on public.daily_boards
for delete using (auth.uid() = user_id);

create policy "daily_columns_select_own" on public.daily_columns
for select using (auth.uid() = user_id);

create policy "daily_columns_insert_own" on public.daily_columns
for insert with check (
  auth.uid() = user_id
  and exists (
    select 1 from public.daily_boards b where b.id = board_id and b.user_id = auth.uid()
  )
);

create policy "daily_columns_update_own" on public.daily_columns
for update using (auth.uid() = user_id)
with check (
  auth.uid() = user_id
  and exists (
    select 1 from public.daily_boards b where b.id = board_id and b.user_id = auth.uid()
  )
);

create policy "daily_columns_delete_own" on public.daily_columns
for delete using (auth.uid() = user_id);

create policy "daily_tasks_select_own" on public.daily_tasks
for select using (auth.uid() = user_id);

create policy "daily_tasks_insert_own" on public.daily_tasks
for insert with check (
  auth.uid() = user_id
  and exists (
    select 1 from public.daily_columns c where c.id = column_id and c.user_id = auth.uid()
  )
);

create policy "daily_tasks_update_own" on public.daily_tasks
for update using (auth.uid() = user_id)
with check (
  auth.uid() = user_id
  and exists (
    select 1 from public.daily_columns c where c.id = column_id and c.user_id = auth.uid()
  )
);

create policy "daily_tasks_delete_own" on public.daily_tasks
for delete using (auth.uid() = user_id);

create policy "attachments_select_own" on public.attachments
for select using (auth.uid() = user_id);

create policy "attachments_insert_own" on public.attachments
for insert with check (auth.uid() = user_id);

create policy "attachments_update_own" on public.attachments
for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "attachments_delete_own" on public.attachments
for delete using (auth.uid() = user_id);
