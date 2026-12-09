-- 단톡방 기능 추가: 최대 인원, 안내 메시지, 나가기
-- Supabase SQL 편집기에서 한 번 실행한다. 공개 키로는 표를 바꿀 수 없다.

-- 1) 대화방 최대 인원 (단톡방 기본 4명, 1:1은 아래 장치에서 2명으로 고정)
alter table public.rooms add column if not exists max_members int not null default 4
  check (max_members between 2 and 20);

-- 2) 메시지 종류: text(일반) / system(초대·나가기 안내)
alter table public.messages add column if not exists kind text not null default 'text'
  check (kind in ('text', 'system'));

-- 3) 정원이 차면 참여자 추가를 막는 장치
create or replace function public.check_room_capacity()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_type text;
  v_max int;
  v_count int;
begin
  select type, max_members into v_type, v_max from rooms where id = new.room_id;
  if v_type = 'dm' then v_max := 2; end if;
  select count(*) into v_count from room_members where room_id = new.room_id;
  if v_count >= v_max then
    raise exception 'ROOM_FULL';
  end if;
  return new;
end;
$$;

drop trigger if exists room_capacity_check on public.room_members;
create trigger room_capacity_check
  before insert on public.room_members
  for each row execute function public.check_room_capacity();

-- 4) 나가기: 단톡방에서만 허용 (1:1은 나가기 없음)
grant delete on public.room_members to anon, authenticated;
create policy "members_leave_group" on public.room_members for delete to anon, authenticated
  using (exists (
    select 1 from public.rooms r
    where r.id = room_members.room_id and r.type = 'group'
  ));
