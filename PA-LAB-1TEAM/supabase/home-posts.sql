-- 홈 홍보 게시물. 기존 public.is_admin(text)가 있는 프로젝트의 SQL 편집기에
-- 이 파일 전체를 붙여 넣고 한 번 실행한다. 표와 함수를 새로 만들고, 기존 표는 바꾸지 않는다.
begin;

create table if not exists public.home_posts (
  id uuid primary key default pg_catalog.gen_random_uuid(),
  title text not null check (pg_catalog.char_length(title) between 1 and 120),
  body text not null check (pg_catalog.char_length(body) between 1 and 3000),
  image_data text check (pg_catalog.octet_length(image_data) <= 1000000),
  image_version uuid,
  created_at timestamptz not null default pg_catalog.now(),
  published_at timestamptz,
  check ((image_data is null) = (image_version is null)),
  constraint home_posts_published_image_required check (published_at is null or image_data is not null)
);

alter table public.home_posts enable row level security;
revoke all on table public.home_posts from public, anon, authenticated;

create index if not exists home_posts_public_order
  on public.home_posts (published_at desc, id desc) where published_at is not null;
create index if not exists home_posts_admin_order
  on public.home_posts (created_at desc, id desc);

create or replace function public.home_posts_list(p_limit integer, p_offset integer)
returns table (id uuid, title text, body text, published_at timestamptz, image_version uuid)
language sql stable security definer set search_path = ''
as $$
  select h.id, h.title, h.body, h.published_at, h.image_version
  from public.home_posts as h
  where h.published_at is not null
  order by h.published_at desc, h.id desc
  limit least(greatest(p_limit, 1), 30) offset greatest(p_offset, 0);
$$;

create or replace function public.home_post_image(p_id uuid, p_version uuid)
returns text
language sql stable security definer set search_path = ''
as $$
  select h.image_data
  from public.home_posts as h
  where h.id = p_id and h.image_version = p_version and h.published_at is not null;
$$;

create or replace function public.admin_home_posts_list(p_pass text, p_limit integer, p_offset integer)
returns table (id uuid, title text, body text, published_at timestamptz, image_version uuid)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if public.is_admin(p_pass) is not true then
    raise exception 'NOT_ADMIN' using errcode = '42501';
  end if;

  return query
    select h.id, h.title, h.body, h.published_at, h.image_version
    from public.home_posts as h
    order by h.created_at desc, h.id desc
    limit least(greatest(p_limit, 1), 30) offset greatest(p_offset, 0);
end;
$$;

create or replace function public.admin_home_post_image(p_pass text, p_id uuid)
returns text
language plpgsql stable security definer set search_path = ''
as $$
begin
  if public.is_admin(p_pass) is not true then
    raise exception 'NOT_ADMIN' using errcode = '42501';
  end if;

  return (select h.image_data from public.home_posts as h where h.id = p_id);
end;
$$;

create or replace function public.admin_home_post_save(
  p_pass text, p_id uuid, p_title text, p_body text, p_image text,
  p_image_changed boolean, p_published boolean
)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_title text;
  v_body text;
  v_image bytea;
  v_image_version uuid;
  v_id uuid;
begin
  if public.is_admin(p_pass) is not true then
    raise exception 'NOT_ADMIN' using errcode = '42501';
  end if;

  v_title := pg_catalog.regexp_replace(p_title, '^[[:space:]]+|[[:space:]]+$', '', 'g');
  v_body := pg_catalog.regexp_replace(p_body, '^[[:space:]]+|[[:space:]]+$', '', 'g');
  if v_title is null or pg_catalog.char_length(v_title) not between 1 and 120
      or v_body is null or pg_catalog.char_length(v_body) not between 1 and 3000
      or p_published is null or p_image_changed is null
      or (p_image is not null and p_image_changed is false) then
    raise exception 'INVALID_POST' using errcode = '22023';
  end if;

  if p_image is not null then
    if pg_catalog.octet_length(p_image) > 1000000
        or p_image !~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+={0,2}$' then
      raise exception 'INVALID_POST_IMAGE' using errcode = '22023';
    end if;
    v_image := pg_catalog.decode(pg_catalog.substr(p_image, 24), 'base64');
    if pg_catalog.octet_length(v_image) < 20
        or pg_catalog.substring(v_image, 1, 3) <> pg_catalog.decode('ffd8ff', 'hex')
        or pg_catalog.substring(v_image, pg_catalog.octet_length(v_image) - 1, 2) <> pg_catalog.decode('ffd9', 'hex') then
      raise exception 'INVALID_POST_IMAGE' using errcode = '22023';
    end if;
    v_image_version := pg_catalog.gen_random_uuid();
  end if;

  if p_id is null then
    if p_published and p_image is null then
      raise exception 'POST_IMAGE_REQUIRED' using errcode = '22023';
    end if;

    insert into public.home_posts (title, body, image_data, image_version, published_at)
    values (v_title, v_body, p_image, v_image_version, case when p_published then pg_catalog.now() end)
    returning id into v_id;
  else
    update public.home_posts as h
    set title = v_title,
        body = v_body,
        image_data = case when p_image_changed then p_image else h.image_data end,
        image_version = case when p_image_changed then v_image_version else h.image_version end,
        published_at = case when p_published then coalesce(h.published_at, pg_catalog.now()) end
    where h.id = p_id
      and (not p_published or case when p_image_changed then p_image else h.image_data end is not null)
    returning h.id into v_id;
  end if;

  if v_id is null then
    if exists (select 1 from public.home_posts as h where h.id = p_id) then
      raise exception 'POST_IMAGE_REQUIRED' using errcode = '22023';
    end if;
    raise exception 'POST_NOT_FOUND' using errcode = 'P0002';
  end if;
  return v_id;
end;
$$;

create or replace function public.admin_home_post_publish(p_pass text, p_id uuid, p_published boolean)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if public.is_admin(p_pass) is not true then
    raise exception 'NOT_ADMIN' using errcode = '42501';
  end if;
  if p_published is null then
    raise exception 'INVALID_POST' using errcode = '22023';
  end if;

  update public.home_posts as h
  set published_at = case when p_published then coalesce(h.published_at, pg_catalog.now()) end
  where h.id = p_id and (not p_published or h.image_data is not null);

  if not found then
    if exists (select 1 from public.home_posts as h where h.id = p_id) then
      raise exception 'POST_IMAGE_REQUIRED' using errcode = '22023';
    end if;
    raise exception 'POST_NOT_FOUND' using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function public.home_posts_list(integer, integer) from public, anon, authenticated;
revoke all on function public.home_post_image(uuid, uuid) from public, anon, authenticated;
revoke all on function public.admin_home_posts_list(text, integer, integer) from public, anon, authenticated;
revoke all on function public.admin_home_post_image(text, uuid) from public, anon, authenticated;
revoke all on function public.admin_home_post_save(text, uuid, text, text, text, boolean, boolean) from public, anon, authenticated;
revoke all on function public.admin_home_post_publish(text, uuid, boolean) from public, anon, authenticated;

grant execute on function public.home_posts_list(integer, integer) to anon, authenticated;
grant execute on function public.home_post_image(uuid, uuid) to anon, authenticated;
grant execute on function public.admin_home_posts_list(text, integer, integer) to anon, authenticated;
grant execute on function public.admin_home_post_image(text, uuid) to anon, authenticated;
grant execute on function public.admin_home_post_save(text, uuid, text, text, text, boolean, boolean) to anon, authenticated;
grant execute on function public.admin_home_post_publish(text, uuid, boolean) to anon, authenticated;

commit;
