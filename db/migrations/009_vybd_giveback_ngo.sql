-- /give-back/join: nonprofits and NGOs apply on their own page (api/site/_giveback.ts). Safe to re-run.
-- Run after 006 and 007, and before deploying the page. A nonprofit's website is optional.
alter table vybd_giveback_signups
  alter column site drop not null,
  add column if not exists phone text,
  add column if not exists city text,
  add column if not exists about text,
  add column if not exists people text,
  add column if not exists fcra text,
  add column if not exists tax_status text,
  add column if not exists source text not null default 'give-back';
