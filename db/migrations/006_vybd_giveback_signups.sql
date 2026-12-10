-- Sign-ups from the /give-back form (api/site/_giveback.ts). Safe to re-run.
create table if not exists vybd_giveback_signups (
  id bigint generated always as identity primary key,
  name text not null,
  email text not null,
  brand text not null,
  site text not null,
  share text,
  today text,
  lang text,
  created_at timestamptz not null default now()
);
create index if not exists vybd_giveback_signups_created_idx on vybd_giveback_signups (created_at desc);
