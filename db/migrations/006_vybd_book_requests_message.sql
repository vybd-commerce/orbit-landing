-- Optional free-text context on /book requests (api/site/_book.ts). Safe to re-run.
alter table vybd_book_requests add column if not exists message text;
