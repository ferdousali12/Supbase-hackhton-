-- Samjha Do - Supabase setup
-- Run this in Supabase Dashboard > SQL Editor.

-- 1) Tables
create table if not exists public.topics (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  details text,
  author_name text,
  created_at timestamptz not null default now(),
  constraint topics_title_length check (char_length(trim(title)) between 1 and 140),
  constraint topics_details_length check (details is null or char_length(details) <= 1000),
  constraint topics_author_name_length check (author_name is null or char_length(author_name) <= 40)
);

create table if not exists public.explanations (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references public.topics(id) on delete cascade,
  body text not null,
  author_name text,
  meet_link text,
  created_at timestamptz not null default now(),
  constraint explanations_body_length check (char_length(trim(body)) between 10 and 5000),
  constraint explanations_author_name_length check (author_name is null or char_length(author_name) <= 40),
  constraint explanations_meet_link_length check (meet_link is null or char_length(meet_link) <= 200),
  constraint explanations_meet_link_format check (
    meet_link is null
    or meet_link ~* '^https://meet\.google\.com/'
  )
);

create table if not exists public.topic_me_toos (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references public.topics(id) on delete cascade,
  browser_id text not null,
  created_at timestamptz not null default now(),
  constraint topic_me_toos_browser_id_length check (char_length(browser_id) between 1 and 128),
  constraint topic_me_toos_unique unique (topic_id, browser_id)
);

-- 2) Helpful indexes
create index if not exists topics_created_at_idx on public.topics (created_at desc);
create index if not exists explanations_topic_id_created_at_idx on public.explanations (topic_id, created_at asc);
create index if not exists topic_me_toos_topic_id_idx on public.topic_me_toos (topic_id);

-- 3) Row Level Security (RLS)
-- This app has no login, so we allow public (anon) reads and inserts.
-- Updates/deletes are NOT allowed. Basic checks reduce bad/empty data.
alter table public.topics enable row level security;
alter table public.explanations enable row level security;
alter table public.topic_me_toos enable row level security;

-- Clean up existing policies if you re-run this script.
drop policy if exists "Public can read topics" on public.topics;
drop policy if exists "Public can create topics" on public.topics;
drop policy if exists "Public can read explanations" on public.explanations;
drop policy if exists "Public can create explanations" on public.explanations;
drop policy if exists "Public can read me toos" on public.topic_me_toos;
drop policy if exists "Public can create me toos" on public.topic_me_toos;

-- Topics: anyone can read, anyone can create (with basic validation)
create policy "Public can read topics"
  on public.topics
  for select
  to anon, authenticated
  using (true);

create policy "Public can create topics"
  on public.topics
  for insert
  to anon, authenticated
  with check (
    char_length(trim(title)) between 1 and 140
    and (details is null or char_length(details) <= 1000)
    and (author_name is null or char_length(author_name) <= 40)
  );

-- Explanations: anyone can read, anyone can create for an existing topic
create policy "Public can read explanations"
  on public.explanations
  for select
  to anon, authenticated
  using (true);

create policy "Public can create explanations"
  on public.explanations
  for insert
  to anon, authenticated
  with check (
    char_length(trim(body)) between 10 and 5000
    and (author_name is null or char_length(author_name) <= 40)
    and (meet_link is null or (char_length(meet_link) <= 200 and meet_link ~* '^https://meet\.google\.com/'))
    and exists (select 1 from public.topics t where t.id = topic_id)
  );

-- Me toos: anyone can read (for counts) and insert once per browser/topic
create policy "Public can read me toos"
  on public.topic_me_toos
  for select
  to anon, authenticated
  using (true);

create policy "Public can create me toos"
  on public.topic_me_toos
  for insert
  to anon, authenticated
  with check (
    char_length(browser_id) between 1 and 128
    and exists (select 1 from public.topics t where t.id = topic_id)
  );

-- 4) Realtime
-- Enable realtime broadcasts for inserts/changes on these tables.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'topics'
  ) then
    alter publication supabase_realtime add table public.topics;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'explanations'
  ) then
    alter publication supabase_realtime add table public.explanations;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'topic_me_toos'
  ) then
    alter publication supabase_realtime add table public.topic_me_toos;
  end if;
end $$;

-- Optional but recommended: ensure full row data is available for realtime events.
alter table public.topics replica identity full;
alter table public.explanations replica identity full;
alter table public.topic_me_toos replica identity full;
