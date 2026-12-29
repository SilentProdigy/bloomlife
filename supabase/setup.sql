-- Bootstrap a new Supabase project. Personal data is separate from opt-in totals.
begin;
create table public.bloom_profiles (
 user_id uuid primary key default auth.uid() references auth.users on delete cascade,
 data jsonb not null, revision integer not null default 1 check (revision>0)
);
alter table public.bloom_profiles enable row level security;
revoke all on public.bloom_profiles from anon,authenticated;
grant select,insert,update,delete on public.bloom_profiles to authenticated;
create policy personal on public.bloom_profiles for all to authenticated
using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);

create schema if not exists bloom_private;
revoke all on schema bloom_private from public, anon;
grant usage on schema bloom_private to authenticated;
create table bloom_private.members (
 person uuid primary key default auth.uid() references auth.users on delete cascade,
 code uuid not null, nickname text not null check(length(nickname) between 1 and 40),
 week date not null, quests integer not null check(quests between 0 and 42)
);
create index on bloom_private.members(code);
alter table bloom_private.members enable row level security;
create policy own on bloom_private.members for all to authenticated
using ((select auth.uid())=person) with check ((select auth.uid())=person);
grant select,insert,update,delete on bloom_private.members to authenticated;
-- Resolve other members only after reading the caller's own membership.
create function bloom_private.roster() returns table(nickname text, week date, quests integer)
language sql stable security definer set search_path='' as $$
 select m.nickname,m.week,m.quests from bloom_private.members m
 where auth.uid() is not null and m.code=(select a.code from bloom_private.members a where a.person=auth.uid())
 order by m.nickname;
$$;
revoke all on function bloom_private.roster() from public,anon;
grant execute on function bloom_private.roster() to authenticated;
create function public.bloom_circle(action text, invite uuid, display_name text, week_of date, completed integer)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare token uuid;
begin
 if auth.uid() is null then raise exception 'Sign in required'; end if;
 select code into token from bloom_private.members where person=auth.uid();
 if action='leave' then
  delete from bloom_private.members where person=auth.uid();
  return null;
 elsif action in ('create','join') then
  if token is not null then raise exception 'Leave your current circle first'; end if;
  token:=case when action='create' then gen_random_uuid() else invite end;
  insert into bloom_private.members(code,nickname,week,quests) values(token,display_name,week_of,completed);
  if action='join' and (select count(*) from bloom_private.roster())<2 then raise exception 'Invalid invitation'; end if;
 elsif action='sync' then
  if token is null then return null; end if;
  update bloom_private.members set nickname=display_name,week=week_of,quests=completed where person=auth.uid();
 else raise exception 'Unknown action';
 end if;
 return jsonb_build_object('code',token,'members',(select jsonb_agg(r) from bloom_private.roster() r));
end $$;
revoke all on function public.bloom_circle(text,uuid,text,date,integer) from public,anon;
grant execute on function public.bloom_circle(text,uuid,text,date,integer) to authenticated;
create table public.bloom_push (
 user_id uuid primary key default auth.uid() references auth.users on delete cascade,
 subscription jsonb not null check (octet_length(subscription::text)<4096)
);
alter table public.bloom_push enable row level security;
revoke all on public.bloom_push from anon,authenticated;
grant select,insert,update,delete on public.bloom_push to authenticated,service_role;
create policy own_push on public.bloom_push for all to authenticated
using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
commit;
