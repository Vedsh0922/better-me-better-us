begin;
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
create table public.relationships (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now()
);
create table public.relationship_members (
  user_id uuid primary key references auth.users(id) on delete restrict,
  relationship_id uuid not null references public.relationships(id),
  role text not null check (role in ('owner','partner')),
  revision uuid not null default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(relationship_id, role), unique(relationship_id,user_id)
);
create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  relationship_id uuid not null unique references public.relationships(id),
  digest bytea not null unique,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now()+interval '24 hours',
  used_at timestamptz
);
alter table public.relationships enable row level security;
alter table public.relationship_members enable row level security;
alter table public.invitations enable row level security;
revoke all on public.relationships, public.relationship_members, public.invitations from public, anon, authenticated;
grant select on public.relationship_members to authenticated;
create policy own_membership on public.relationship_members for select to authenticated using (user_id=(select auth.uid()));

create function public.create_space() returns void language plpgsql security definer set search_path='' as $$
declare rid uuid;
begin
  insert into public.relationships default values returning id into rid;
  insert into public.relationship_members(user_id,relationship_id,role) values(auth.uid(),rid,'owner');
end $$;

create function public.issue_invite() returns text language plpgsql security definer set search_path='' as $$
declare rid uuid; token text := replace(gen_random_uuid()::text,'-','');
begin
  select relationship_id into strict rid from public.relationship_members where user_id=auth.uid() and role='owner' for update;
  if exists(select from public.relationship_members where relationship_id=rid and role='partner') then raise exception 'Already paired'; end if;
  insert into public.invitations(relationship_id,digest) values(rid,sha256(convert_to(token,'UTF8')))
    on conflict (relationship_id) do update set digest=excluded.digest,created_at=now(),expires_at=excluded.expires_at,used_at=null;
  return token;
end $$;

create function public.join_space(code text) returns void language plpgsql security definer set search_path='' as $$
declare rid uuid; hash bytea := sha256(convert_to(lower(trim(code)),'UTF8'));
begin
  select m.relationship_id into rid from public.relationship_members m join public.invitations i using(relationship_id)
    where i.digest=hash and m.role='owner' for update of m;
  update public.invitations set used_at=clock_timestamp() where relationship_id=rid and digest=hash and used_at is null and expires_at>clock_timestamp();
  if not found then raise exception 'Code is invalid, expired or already used'; end if;
  insert into public.relationship_members(user_id,relationship_id,role) values(auth.uid(),rid,'partner');
  update public.relationship_members set revision=gen_random_uuid(),updated_at=now() where relationship_id=rid and role='owner';
end $$;

create function public.space_state() returns table(user_id uuid,relationship_id uuid,role text,revision uuid,paired boolean)
language sql stable security definer set search_path='' as $$
  select m.user_id,m.relationship_id,m.role,m.revision,exists(select from public.relationship_members p where p.relationship_id=m.relationship_id and p.role='partner')
  from public.relationship_members m where m.user_id=auth.uid();
$$;
revoke all on function public.create_space(),public.issue_invite(),public.join_space(text),public.space_state() from public, anon;
grant execute on function public.create_space(),public.issue_invite(),public.join_space(text),public.space_state() to authenticated;
commit;
