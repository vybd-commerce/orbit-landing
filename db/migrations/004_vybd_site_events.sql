-- Consented visitor events from the v2 pages (redesign/v2-site/src/analytics.js -> api/site/track.ts).
-- No IP, no cookie: visitor_hash changes every UTC day. Safe to re-run.
create table if not exists vybd_site_events (
  id bigint generated always as identity primary key,
  event text not null,
  page text,
  path text,
  referrer text,
  props jsonb not null default '{}'::jsonb,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  ref text,
  country text,
  visitor_hash text,
  created_at timestamptz not null default now()
);
create index if not exists vybd_site_events_created_idx on vybd_site_events (created_at desc);
create index if not exists vybd_site_events_event_idx on vybd_site_events (event, created_at desc);
