begin;
create function private.valid_tasks(items jsonb) returns boolean language sql immutable set search_path='' as $$
  select jsonb_typeof(items)='array' and jsonb_array_length(items) between 1 and 100 and not exists (
    select from jsonb_array_elements(items) as x where (
      jsonb_typeof(x->'done')='boolean' and jsonb_typeof(x->'text')='string' and length(trim(x->>'text')) between 1 and 250
      and jsonb_typeof(x->'note')='string' and length(x->>'note')<=2000
      and x->>'group' in ('Communication','Patience','Understanding','Efforts','Trust','Personal growth')
    ) is not true);
$$;
create function private.valid_review(items jsonb) returns boolean language sql immutable set search_path='' as $$
  select jsonb_typeof(items)='array' and jsonb_array_length(items)=8 and not exists (
    select from jsonb_array_elements(items) as x where (
      jsonb_typeof(x->'score')='number' and x->>'score' in ('1','2','3','4','5')
      and jsonb_typeof(x->'feedback')='string' and length(x->>'feedback')<=2000
      and jsonb_typeof(x->'example')='string' and length(x->>'example')<=2000
    ) is not true);
$$;
create function private.valid_answers(a text[],n int) returns boolean language sql immutable set search_path='' as $$
  select array_ndims(a)=1 and cardinality(a)=n and not exists(select from unnest(a) v where v is null or length(v)>5000);
$$;
create function private.before_edit() returns trigger language plpgsql set search_path='' as $$
begin
  new.updated_at=clock_timestamp();return new;
end $$;
create function private.changed() returns trigger language plpgsql security definer set search_path='' as $$
begin
  update public.relationship_members set revision=gen_random_uuid(),updated_at=clock_timestamp()
    where relationship_id=new.relationship_id and (tg_argv[0]='shared' or user_id=new.user_id);
  return new;
end $$;

do $$
declare
  rec record;
  readable text;
  writable text;
begin
  for rec in select * from (values
    ('daily_tasks','owner','shared','tasks','tasks jsonb not null check(private.valid_tasks(tasks)), unique(relationship_id,entry_date)'),
    ('self_ratings','owner','shared','score','score smallint not null check(score between 1 and 5), unique(relationship_id,entry_date)'),
    ('behaviour_reviews','partner','shared','items,answers','items jsonb not null check(private.valid_review(items)), answers text[] not null check(private.valid_answers(answers,5)), unique(relationship_id,entry_date)'),
    ('journal_entries','owner','private','answers,draft','answers text[] check(answers is null or private.valid_answers(answers,8)), draft text[] check(draft is null or private.valid_answers(draft,8)), check(answers is not null or draft is not null), unique(user_id,entry_date)'),
    ('improvement_goals','owner','shared','title,description,target,status', $def$title text not null check(length(trim(title)) between 1 and 150),description text not null check(length(description)<=5000),target date check(target>=entry_date),status text not null check(status in ('Planned','In progress','Completed')),unique(relationship_id,id)$def$),
    ('goal_notes','owner','private','body','goal_id uuid not null unique,body text not null check(length(body)<=5000),foreign key(relationship_id,goal_id) references public.improvement_goals(relationship_id,id)'),
    ('goal_updates','system','shared','', 'goal_id uuid not null,status text not null,foreign key(relationship_id,goal_id) references public.improvement_goals(relationship_id,id)'),
    ('feedback_notes','partner','shared','', $def$kind text not null check(kind in ('Appreciation','Suggestion','Constructive feedback')),body text not null check(length(trim(body)) between 1 and 5000), unique(relationship_id,id)$def$),
    ('feedback_responses','both','shared','', $def$note_id uuid not null,body text not null check(length(trim(body)) between 1 and 5000),change_plan text not null check(length(change_plan)<=5000), foreign key(relationship_id,note_id) references public.feedback_notes(relationship_id,id)$def$),
    ('user_preferences','both','private','reminders','reminders boolean not null,unique(user_id)')
  ) as rows(t,writer,visibility,editable,fields) loop
    execute format('create table public.%I (
      id uuid primary key default gen_random_uuid(), relationship_id uuid not null, user_id uuid not null default auth.uid(),
      entry_date date not null, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
      foreign key(relationship_id,user_id) references public.relationship_members(relationship_id,user_id), %s)',rec.t,rec.fields);
    execute format('create index on public.%I(relationship_id,entry_date desc,created_at desc)',rec.t);
    execute format('create index on public.%I(user_id,entry_date desc)',rec.t);
    execute format('alter table public.%I enable row level security',rec.t);
    execute format('revoke all on public.%I from public,anon,authenticated',rec.t);
    execute format('grant select on public.%I to authenticated',rec.t);
    readable := 'relationship_id in (select relationship_id from public.relationship_members where user_id=auth.uid())';
    if rec.visibility='private' then readable:=readable||' and user_id=auth.uid()'; end if;
    execute format('create policy read_member on public.%I for select to authenticated using (%s)',rec.t,readable);
    if rec.writer='system' then continue; end if;
    writable := format('user_id=auth.uid() and relationship_id in (select relationship_id from public.relationship_members where user_id=auth.uid() and (%L=''both'' or role=%L))',rec.writer,rec.writer);
    if rec.t='feedback_responses' then writable:=writable||' and (change_plan='''' or exists(select from public.relationship_members where user_id=auth.uid() and role=''owner''))'; end if;
    execute format('create policy add_own on public.%I for insert to authenticated with check (%s)',rec.t,writable);
    execute format('grant insert(relationship_id,entry_date,%s) on public.%I to authenticated',
      (select string_agg(quote_ident(column_name), ',') from information_schema.columns where table_schema='public' and table_name=rec.t and ordinal_position>6),rec.t);
    if rec.editable<>'' then
      execute format('grant update(%s) on public.%I to authenticated',rec.editable,rec.t);
      execute format('create policy edit_own on public.%I for update to authenticated using (%s) with check (%s)',rec.t,writable,writable);
      execute format('create trigger edit before update on public.%I for each row execute function private.before_edit()',rec.t);
    end if;
    execute format('create trigger notify after insert or update on public.%I for each row execute function private.changed(%L)',rec.t,rec.visibility);
  end loop;
end $$;
create index on public.feedback_responses(note_id,created_at);
create index on public.goal_updates(goal_id,created_at);
create function private.log_goal() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if tg_op='INSERT' or new.status<>old.status then
    insert into public.goal_updates(relationship_id,user_id,entry_date,goal_id,status)
      values(new.relationship_id,new.user_id,current_date,new.id,new.status);
  end if;return new;
end $$;
create trigger goal_history after insert or update on public.improvement_goals for each row execute function private.log_goal();
commit;
