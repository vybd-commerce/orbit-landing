-- /give-back now takes brands and nonprofits (api/site/_giveback.ts). Safe to re-run.
-- Run after 006 and before deploying the new form. For a nonprofit, `brand` holds the organization's name.
alter table vybd_giveback_signups
  add column if not exists kind text not null default 'brand',
  add column if not exists give text,
  add column if not exists country text,
  add column if not exists charity_id text,
  add column if not exists needs text,
  add column if not exists can_receive text;
