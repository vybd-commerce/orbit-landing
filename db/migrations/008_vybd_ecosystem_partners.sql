-- Sign-ups from the /ecosystem form (api/site/_ecosystem.ts). Safe to re-run.
-- A partner's logo shows on the public wall (/ecosystem, /ecosystem/wall) only once
-- status = 'approved' and show_logo is true. Approve from the review link in Discord, or:
--   update vybd_ecosystem_partners set status = 'approved', reviewed_at = now() where id = 123;
create table if not exists vybd_ecosystem_partners (
  id bigint generated always as identity primary key,
  company text not null,
  name text not null,
  email text not null,
  site text not null,
  role text not null default 'both',          -- refer | receive | both
  services text[] not null default '{}',
  about text,
  logo text,                                  -- data URL, at most ~200 KB
  logo_source text,                           -- upload | site | null
  show_logo boolean not null default true,
  status text not null default 'pending',     -- pending | approved | hidden
  ref text,                                   -- ?ref= the visitor arrived with
  lang text,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);
create index if not exists vybd_ecosystem_partners_status_idx on vybd_ecosystem_partners (status, reviewed_at);
