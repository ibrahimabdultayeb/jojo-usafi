-- BE-13 / UNAPPLIED. DEVELOPMENT ONLY. Never place in migrations or production.
-- Owner must independently verify Dashboard project dyjhacbbedytcstxxjzl first.
-- Administrative marker only: not proof of project identity.
-- Plain CREATE/INSERT deliberately refuse duplicate installation; never adopt.
begin;
create schema jojo_qa;
revoke all on schema jojo_qa from public, anon, authenticated, service_role;

create table jojo_qa.installation (
  singleton boolean primary key check (singleton),
  project_ref text not null check (project_ref = 'dyjhacbbedytcstxxjzl'),
  environment text not null check (environment = 'development')
);
insert into jojo_qa.installation values (true, 'dyjhacbbedytcstxxjzl', 'development');

alter table jojo_qa.installation enable row level security;
revoke all on table jojo_qa.installation from public, anon, authenticated, service_role;
commit;
