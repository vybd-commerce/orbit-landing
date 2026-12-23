-- Referral links, invites and the agreement step for /ecosystem (api/site/_ecosystem.ts).
-- Run after 008. Safe to re-run.
--
-- Each partner gets a ref_code (their link: vybd.ai/ecosystem?ref=CODE). Someone who signs up
-- through it gets referred_by = that partner. Partners can also log invites by email; an invite
-- is "joined" once someone signs up with that email or through the link.
-- A logo shows on the public wall only when status = 'approved', agreement_signed_at is set
-- and show_logo is true.

alter table vybd_ecosystem_partners
  add column if not exists phone text,
  add column if not exists title text,
  add column if not exists country text,
  add column if not exists us_regions text,
  add column if not exists consent_at timestamptz,
  add column if not exists ref_code text,
  add column if not exists referred_by bigint references vybd_ecosystem_partners (id),
  add column if not exists approved_at timestamptz,
  add column if not exists agreement_signed_at timestamptz;

-- Give partners from before this migration a code.
update vybd_ecosystem_partners
  set ref_code = substr(md5(random()::text || id::text), 1, 8)
  where ref_code is null;

-- Partners approved before this migration were already on the wall; keep them there.
update vybd_ecosystem_partners
  set approved_at = coalesce(approved_at, reviewed_at, now()),
      agreement_signed_at = coalesce(agreement_signed_at, reviewed_at, now())
  where status = 'approved' and approved_at is null;

create unique index if not exists vybd_ecosystem_partners_ref_idx on vybd_ecosystem_partners (ref_code);
create index if not exists vybd_ecosystem_partners_email_idx on vybd_ecosystem_partners (lower(email));
create index if not exists vybd_ecosystem_partners_referred_idx on vybd_ecosystem_partners (referred_by);

create table if not exists vybd_ecosystem_invites (
  id bigint generated always as identity primary key,
  partner_id bigint not null references vybd_ecosystem_partners (id) on delete cascade,
  email text not null,                        -- lower-cased
  company text,
  emailed_at timestamptz,                     -- when Vybd emailed the invite (approved partners only)
  joined_id bigint references vybd_ecosystem_partners (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (partner_id, email)
);
create index if not exists vybd_ecosystem_invites_email_idx on vybd_ecosystem_invites (email);
