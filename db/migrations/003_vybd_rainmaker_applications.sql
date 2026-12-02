-- Applications from /rainmaker (api/site/rainmaker.ts). Safe to re-run.
create table if not exists vybd_rainmaker_applications (
  id bigint generated always as identity primary key,
  name text not null,
  email text not null,
  location text not null,
  chat text,
  network text not null,
  link text,
  lang text,
  created_at timestamptz not null default now()
);
create index if not exists vybd_rainmaker_applications_created_idx on vybd_rainmaker_applications (created_at desc);
