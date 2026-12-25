begin;
-- Thay UUID dưới đây bằng User UID của chủ sở hữu trước khi chạy.
create function public.is_owner() returns boolean language sql stable security invoker
set search_path='' as $$
 select coalesce(auth.uid()='19307fc5-72ed-4f8e-9563-7a9c547126b5'::uuid,false)
$$;
revoke all on function public.is_owner() from public,anon;
grant execute on function public.is_owner() to authenticated;
create table public.goals(
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 title text not null check(length(trim(title))>0), description text,
 scope text not null check(scope in ('yearly','lifetime')), target_year integer,
 check((scope='yearly' and target_year is not null and target_year between 1000 and 9999)
 or (scope='lifetime' and target_year is null)),
 category text not null check(length(trim(category))>0),
 priority text not null default 'medium' check(priority in ('low','medium','high')),
 visibility text not null default 'completed_only' check(visibility in ('completed_only','always_public','private')),
 status text not null default 'pending' check(status in ('pending','in_progress','completed')),
 progress_current numeric check(progress_current>=0), progress_target numeric check(progress_target>0), progress_unit text,
 completed_at timestamptz, reflection text, proof_url text,
 sort_order integer not null default 0, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(id,owner_id)
);
create table public.subtasks(
 id uuid primary key default gen_random_uuid(),
 goal_id uuid not null, owner_id uuid not null,
 title text not null check(length(trim(title))>0), is_done boolean not null default false, sort_order integer not null default 0,
 foreign key(goal_id,owner_id) references public.goals(id,owner_id) on delete cascade
);
create index on public.goals(owner_id,sort_order);
create index on public.goals(target_year,visibility,status);
create index on public.subtasks(goal_id,sort_order);
alter table public.goals enable row level security;
alter table public.subtasks enable row level security;
revoke all on public.goals, public.subtasks from public,anon,authenticated;
grant select on public.goals,public.subtasks to anon,authenticated;
grant insert,update,delete on public.goals,public.subtasks to authenticated;
create policy visible on public.goals for select to anon,authenticated using
 (visibility='always_public' or (visibility='completed_only' and status='completed'));
create policy visible on public.subtasks for select to anon,authenticated using
 (exists(select 1 from public.goals g where g.id=goal_id and
 (g.visibility='always_public' or (g.visibility='completed_only' and g.status='completed'))));
create policy own on public.goals for all to authenticated
 using(public.is_owner() and owner_id=auth.uid()) with check(public.is_owner() and owner_id=auth.uid());
create policy own on public.subtasks for all to authenticated
 using(public.is_owner() and owner_id=auth.uid()) with check(public.is_owner() and owner_id=auth.uid());

-- 0 = tất cả, -1 = cả đời. Danh mục theo phạm vi, tháng theo ngày hoàn thành UTC.
create function public.get_public_stats(p_year integer) returns jsonb
language sql stable security definer set search_path='' as $$
with v as (select target_year,category,status='completed' done,status='in_progress' active,
 completed_at at time zone 'UTC' dt from public.goals where visibility<>'private'),
 y as (select * from v where p_year=0 or target_year=p_year or (p_year=-1 and target_year is null)),
 counts as (select count(*) n,count(*) filter(where done) d,count(*) filter(where active) a from y),
 life as (select count(*) t,count(*) filter(where done) c from v where target_year is null)
select jsonb_build_object(
 'year_total',n,'year_completed',d,'year_remaining',n-d,'year_in_progress',a,
 'year_completion_rate',coalesce(round(100.0*d/nullif(n,0)),0),
 'lifetime_completed',c,'lifetime_total',t,'lifetime_remaining',t-c,
 'total_completed_all_time',(select count(*) from v where done),
 'by_category',coalesce((select jsonb_object_agg(category,num) from
 (select category,count(*) num from y where done group by category) cat),'{}'::jsonb),
 'by_month',(select jsonb_agg(num order by m) from
 (select m,count(dt) num from generate_series(1,12) m left join v on done and extract(month from dt)=m
 and (extract(year from dt)=p_year or p_year=0 or (p_year=-1 and target_year is null)) group by m) months),
 'available_years',coalesce((select jsonb_agg(distinct target_year order by target_year) from v where target_year is not null),'[]'::jsonb)
) from counts,life
$$;
revoke all on function public.get_public_stats(integer) from public;
grant execute on function public.get_public_stats(integer) to anon,authenticated;

-- Một giao dịch cho mục tiêu và các bước con. Khôi phục lỗi sẽ rollback.
create function public.save_goals(items jsonb, replace_all boolean default false)
returns void language plpgsql security invoker set search_path='' as $$
declare item jsonb; g public.goals;
begin
 if not public.is_owner() then raise exception 'Unauthorized'; end if;
 if jsonb_typeof(items) is distinct from 'array' then raise exception 'Invalid data'; end if;
 if replace_all then delete from public.goals where owner_id=auth.uid(); end if;
 for item in select value from jsonb_array_elements(items) loop
 g:=jsonb_populate_record(null::public.goals,item);
 g.owner_id:=auth.uid();
 g.updated_at:=now();
 delete from public.goals where id=g.id;
 insert into public.goals select g.*;
 insert into public.subtasks(id,goal_id,owner_id,title,is_done,sort_order)
 select s.id,g.id,g.owner_id,s.title,s.is_done,s.sort_order
 from jsonb_to_recordset(item->'subtasks') as s(id uuid,title text,is_done boolean,sort_order integer);
 end loop;
end $$;
revoke all on function public.save_goals(jsonb,boolean) from public,anon;
grant execute on function public.save_goals(jsonb,boolean) to authenticated;
commit;
