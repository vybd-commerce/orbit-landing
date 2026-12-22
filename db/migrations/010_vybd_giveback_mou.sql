-- /give-back/mou: partner MOU signatures (api/site/_mou.ts), and how a nonprofit chooses recipients
-- (api/site/_giveback.ts). Safe to re-run. Run before deploying the MOU page.
-- The MOU takes effect when Vybd countersigns: fill in countersigned_at and countersigned_by.
create table if not exists vybd_giveback_mou (
  id bigint generated always as identity primary key,
  org text not null,
  reg_no text not null,
  country text not null,
  name text not null,
  title text not null,
  email text not null,
  signature text not null,
  version text not null,
  ip text,
  user_agent text,
  signed_at timestamptz not null default now(),
  countersigned_at timestamptz,
  countersigned_by text
);
create index if not exists vybd_giveback_mou_signed_idx on vybd_giveback_mou (signed_at desc);
alter table vybd_giveback_signups add column if not exists selection text;
