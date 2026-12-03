-- Requests from /book (api/site/_book.ts): the team emails back to set up the call. Safe to re-run.
create table if not exists vybd_book_requests (
  id bigint generated always as identity primary key,
  email text not null,
  site text not null,
  revenue text not null,
  route text,
  lang text,
  created_at timestamptz not null default now(),
  message text
);
create index if not exists vybd_book_requests_created_idx on vybd_book_requests (created_at desc);
