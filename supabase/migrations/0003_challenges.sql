-- 0003_challenges.sql
--
-- Daily community challenges: invitations to build, shown with instructions.
-- Challenges are NOT verified by automated image recognition; they are
-- prompts for the community to interpret and build collaboratively.

create table challenges (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status text not null default 'upcoming' check (status in ('upcoming', 'active', 'ended')),
  created_at timestamptz not null default now()
);

alter table challenges enable row level security;

create policy challenges_select_all on challenges
  for select using (true);

-- Seed an initial set of always-active challenges. New challenges should be
-- added through the Supabase dashboard or migrations with appropriate
-- starts_at / ends_at windows.
insert into challenges (title, description, starts_at, ends_at, status) values
  ('Build a tree', 'Place pixels to grow a tree somewhere in the world.', '2026-01-01T00:00:00Z', '2099-12-31T23:59:59Z', 'active'),
  ('Smiley face', 'Create a classic yellow smiley face.', '2026-01-01T00:00:00Z', '2099-12-31T23:59:59Z', 'active'),
  ('Five-colour build', 'Build something using only five colours.', '2026-01-01T00:00:00Z', '2099-12-31T23:59:59Z', 'active'),
  ('Rainbow', 'Create a rainbow somewhere in the world.', '2026-01-01T00:00:00Z', '2099-12-31T23:59:59Z', 'active'),
  ('Small house', 'Make a small house with a roof and a door.', '2026-01-01T00:00:00Z', '2099-12-31T23:59:59Z', 'active');

comment on table challenges is 'Community build challenges (invitations, not image-recognition tests).';
