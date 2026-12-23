-- What each person on the waitlist is waiting for (api/site/_waitlist.ts): 'plan' is Vybd Plan,
-- 'ops' is the self-use operations tool for brands under $10M. Everyone already on the list
-- joined for Vybd Plan. Run this before deploying the code that uses it. Safe to re-run.
--
-- Who is waiting for the operations tool:
--   select email, updated_at from vybd_waitlist where 'ops' = any(products) order by updated_at desc;
alter table vybd_waitlist add column if not exists products text[] not null default '{plan}';
-- Sign-ups from /founders saved before this ran have source 'founders' but no 'ops' yet.
update vybd_waitlist set products = array_append(products, 'ops') where source = 'founders' and not ('ops' = any(products));
