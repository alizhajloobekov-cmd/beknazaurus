-- =====================================================================
-- BEKNAZAURUS — дополнения: антиспам, статистика, настройки, уведомления
-- Supabase → SQL Editor → вставить файл → Run. Можно запускать повторно.
-- =====================================================================

-- ---------- Антиспам для комментариев ----------
-- не чаще раза в 15 секунд, не больше 30 в час, не больше одной ссылки
create or replace function public.prepare_comment() returns trigger
language plpgsql security definer set search_path = public as $$
declare recent int; hourly int; links int;
begin
  new.user_id := auth.uid();
  new.hidden := false;
  new.body := btrim(new.body);
  select coalesce(nullif(p.name, ''), split_part(p.email, '@', 1)) into new.author_name
    from public.profiles p where p.id = auth.uid();
  if public.is_admin() then return new; end if;
  select count(*) into recent from public.comments
    where user_id = auth.uid() and created_at > now() - interval '15 seconds';
  if recent > 0 then raise exception 'Подождите несколько секунд перед следующим комментарием.'; end if;
  select count(*) into hourly from public.comments
    where user_id = auth.uid() and created_at > now() - interval '1 hour';
  if hourly >= 30 then raise exception 'Слишком много комментариев за час. Попробуйте позже.'; end if;
  select count(*) into links from regexp_matches(new.body, '(https?://|www\.|t\.me/)', 'gi');
  if links > 1 then raise exception 'В комментарии можно оставить не больше одной ссылки.'; end if;
  return new;
end $$;

-- ---------- Статистика просмотров ----------
create table if not exists public.page_views (
  id         bigserial primary key,
  path       text not null check (char_length(path) between 1 and 200),
  ref        text check (ref is null or char_length(ref) <= 200),
  lang       text check (lang is null or char_length(lang) <= 5),
  created_at timestamptz not null default now()
);
create index if not exists page_views_created_idx on public.page_views (created_at);
alter table public.page_views enable row level security;
drop policy if exists "views: anyone can add" on public.page_views;
create policy "views: anyone can add" on public.page_views for insert with check (true);
drop policy if exists "views: admin read" on public.page_views;
create policy "views: admin read" on public.page_views for select using (public.is_admin());

create or replace function public.view_stats(days int default 30) returns json
language sql stable security definer set search_path = public as $$
  select case when not public.is_admin() then null else json_build_object(
    'total', (select count(*) from page_views where created_at > now() - make_interval(days => days)),
    'today', (select count(*) from page_views where created_at > date_trunc('day', now())),
    'daily', (select coalesce(json_agg(x order by x.d), '[]'::json) from (
        select (created_at at time zone 'Asia/Bishkek')::date d, count(*) n from page_views
        where created_at > now() - make_interval(days => days) group by 1) x),
    'top', (select coalesce(json_agg(x), '[]'::json) from (
        select path, count(*) n from page_views where created_at > now() - make_interval(days => days)
        group by path order by n desc limit 10) x),
    'refs', (select coalesce(json_agg(x), '[]'::json) from (
        select ref, count(*) n from page_views where ref is not null and created_at > now() - make_interval(days => days)
        group by ref order by n desc limit 8) x)
  ) end $$;
grant execute on function public.view_stats(int) to authenticated;

-- ---------- Настройки (видит только администратор) ----------
create table if not exists public.settings (key text primary key, value text);
alter table public.settings enable row level security;
drop policy if exists "settings: admin" on public.settings;
create policy "settings: admin" on public.settings for all using (public.is_admin()) with check (public.is_admin());

-- ---------- Уведомления в Telegram ----------
create extension if not exists pg_net with schema extensions;

create or replace function public.tg_notify(msg text) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare tok text; chat text;
begin
  select value into tok from public.settings where key = 'tg_token';
  select value into chat from public.settings where key = 'tg_chat';
  if coalesce(tok, '') = '' or coalesce(chat, '') = '' then return; end if;
  perform net.http_post(
    url := 'https://api.telegram.org/bot' || tok || '/sendMessage',
    body := jsonb_build_object('chat_id', chat, 'text', msg, 'disable_web_page_preview', true),
    headers := '{"Content-Type": "application/json"}'::jsonb);
exception when others then null;   -- уведомление не должно ломать заказ или форму
end $$;
revoke execute on function public.tg_notify(text) from public, anon, authenticated;

create or replace function public.tg_test() returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  perform public.tg_notify('✅ BEKNAZAURUS: уведомления работают.');
end $$;
grant execute on function public.tg_test() to authenticated;

create or replace function public.notify_order() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    perform public.tg_notify('🧾 Новый заказ: ' || new.title || ' — ' || new.amount || ' ' || new.currency ||
      coalesce(E'\n' || new.contact_name, '') || coalesce(' · ' || new.contact, '') || coalesce(E'\n' || new.note, ''));
  elsif new.status = 'paid' and old.status is distinct from 'paid' then
    perform public.tg_notify('✅ Оплачено: ' || new.title || ' — ' || new.amount || ' ' || new.currency ||
      coalesce(E'\n' || new.contact_name, '') || coalesce(' · ' || new.contact, ''));
  end if;
  return new;
end $$;
drop trigger if exists orders_notify on public.orders;
create trigger orders_notify after insert or update of status on public.orders
  for each row execute function public.notify_order();

create or replace function public.notify_message() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform public.tg_notify((case when new.form = 'subscribe' then '📬 Новый подписчик' else '✉️ Сообщение с сайта (' || new.form || ')' end) ||
    coalesce(E'\n' || (select string_agg(key || ': ' || value, E'\n') from jsonb_each_text(new.data)), ''));
  return new;
end $$;
drop trigger if exists messages_notify on public.messages;
create trigger messages_notify after insert on public.messages
  for each row execute function public.notify_message();
