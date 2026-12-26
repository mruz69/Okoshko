-- Per-business notification preferences.
-- Disabled business overrides must win over global defaults; otherwise an opt-out
-- silently falls back to the enabled global template.

CREATE OR REPLACE FUNCTION public.owner_templates_list(p_tg bigint, p_params jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_b uuid := nullif(p_params->>'business_id', '')::uuid;
  v_loc text;
begin
  if v_b is null then raise exception 'business_not_found'; end if;
  perform 1 from public.owner_ctx(p_tg, v_b);
  select locale into v_loc from public.businesses where id = v_b;

  return jsonb_build_object(
    'locale', v_loc,
    'unlimited', public.has_feature(v_b, 'templates_unlimited'),
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'kind', k.kind,
        'body', coalesce(c.body, s.body, ''),
        'default_body', coalesce(s.body, ''),
        'is_custom', c.id is not null,
        'is_enabled', coalesce(c.is_enabled, s.is_enabled, true)
      ) order by k.ord)
      from unnest(public.editable_template_kinds()) with ordinality as k(kind, ord)
      left join public.notification_templates s
        on s.business_id is null and s.kind = k.kind and s.channel = 'telegram' and s.locale = v_loc
      left join public.notification_templates c
        on c.business_id = v_b and c.kind = k.kind and c.channel = 'telegram' and c.locale = v_loc
    ), '[]'::jsonb)
  );
end;
$function$;

CREATE OR REPLACE FUNCTION public.owner_template_save(p_tg bigint, p_params jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_b uuid := nullif(p_params->>'business_id', '')::uuid;
  v_kind text := coalesce(p_params->>'kind', '');
  v_body text := btrim(coalesce(p_params->>'body', ''));
  v_loc text;
  v_bad text;
  v_cnt int;
begin
  if v_b is null then raise exception 'business_not_found'; end if;
  perform 1 from public.owner_ctx(p_tg, v_b);
  if not (v_kind = any (public.editable_template_kinds())) then raise exception 'invalid_template'; end if;
  if v_body = '' or length(v_body) > 1000 then raise exception 'invalid_template'; end if;

  select (t.x)[1] into v_bad
  from regexp_matches(v_body, '\{(\w+)\}', 'g') as t(x)
  where (t.x)[1] <> all (array['client_name', 'business_name', 'date', 'time', 'services', 'total_price', 'delay'])
  limit 1;
  if v_bad is not null then raise exception 'unknown_variable'; end if;

  select locale into v_loc from public.businesses where id = v_b;
  if not public.has_feature(v_b, 'templates_unlimited') then
    select count(*) into v_cnt
    from public.notification_templates
    where business_id = v_b
      and channel = 'telegram'
      and locale = v_loc
      and kind = any (public.editable_template_kinds())
      and kind <> v_kind;
    if v_cnt >= 1 then raise exception 'limit_templates'; end if;
  end if;

  -- Editing text must not silently re-enable a notification the owner disabled.
  update public.notification_templates
  set body = v_body
  where business_id = v_b and kind = v_kind and channel = 'telegram' and locale = v_loc;
  if not found then
    insert into public.notification_templates (business_id, kind, channel, locale, body, is_enabled)
    values (v_b, v_kind, 'telegram', v_loc, v_body, true);
  end if;
  return public.owner_templates_list(p_tg, p_params);
end;
$function$;

CREATE OR REPLACE FUNCTION public.owner_template_toggle(p_tg bigint, p_params jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_b uuid := nullif(p_params->>'business_id', '')::uuid;
  v_kind text := coalesce(p_params->>'kind', '');
  v_enabled boolean;
  v_loc text;
  v_body text;
  v_cnt int;
begin
  if v_b is null then raise exception 'business_not_found'; end if;
  if jsonb_typeof(p_params->'is_enabled') is distinct from 'boolean' then
    raise exception 'bad_request';
  end if;
  v_enabled := (p_params->>'is_enabled')::boolean;

  perform 1 from public.owner_ctx(p_tg, v_b);
  if not public.has_feature(v_b, 'reminders_templates') then raise exception 'feature_locked'; end if;
  if not (v_kind = any (public.editable_template_kinds())) then raise exception 'invalid_template'; end if;
  select locale into v_loc from public.businesses where id = v_b;

  if not public.has_feature(v_b, 'templates_unlimited') then
    select count(*) into v_cnt
    from public.notification_templates
    where business_id = v_b
      and channel = 'telegram'
      and locale = v_loc
      and kind = any (public.editable_template_kinds())
      and kind <> v_kind;
    if v_cnt >= 1 then raise exception 'limit_templates'; end if;
  end if;
  select body into v_body
  from public.notification_templates
  where business_id is null and kind = v_kind and channel = 'telegram' and locale = v_loc
  limit 1;
  v_body := coalesce(v_body, '');

  update public.notification_templates
  set is_enabled = v_enabled
  where business_id = v_b and kind = v_kind and channel = 'telegram' and locale = v_loc;

  if not found then
    begin
      insert into public.notification_templates (business_id, kind, channel, locale, body, is_enabled)
      values (v_b, v_kind, 'telegram', v_loc, v_body, v_enabled);
    exception when unique_violation then
      update public.notification_templates
      set is_enabled = v_enabled
      where business_id = v_b and kind = v_kind and channel = 'telegram' and locale = v_loc;
    end;
  end if;

  return public.owner_templates_list(p_tg, p_params);
end;
$function$;

CREATE OR REPLACE FUNCTION public.owner_act_template_toggle(p_tg bigint, p_params jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_b uuid;
begin
  begin
    v_b := (p_params->>'business_id')::uuid;
  exception when others then
    raise exception 'bad_request';
  end;
  if v_b is null then raise exception 'bad_request'; end if;
  perform public.owner_ctx(p_tg, v_b);
  if not public.has_feature(v_b, 'reminders_templates') then raise exception 'feature_locked'; end if;
  return public.owner_template_toggle(p_tg, p_params)
    || jsonb_build_object('editable', true);
end;
$function$;

INSERT INTO public.owner_actions(action, fn, is_enabled)
VALUES ('template_toggle', 'owner_act_template_toggle', true)
ON CONFLICT (action) DO UPDATE
SET fn = EXCLUDED.fn, is_enabled = true;

-- These are new SECURITY DEFINER functions. The project's default function ACL
-- grants EXECUTE to anon/authenticated, so explicitly restrict both entry points
-- to the trusted service-role owner API dispatcher.
REVOKE ALL ON FUNCTION public.owner_template_toggle(bigint, jsonb) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.owner_act_template_toggle(bigint, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.owner_template_toggle(bigint, jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION public.owner_act_template_toggle(bigint, jsonb) TO service_role;

CREATE OR REPLACE FUNCTION public.claim_due_notifications_base(p_limit integer DEFAULT 30)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_result jsonb;
begin
  /* Напоминания по отменённым и прошедшим записям не отправляем. */
  update public.notification_outbox o
  set status = 'cancelled', last_error = 'booking_inactive'
  where o.status = 'pending'
    and o.scheduled_for <= now()
    and o.kind in ('reminder_24h', 'reminder_3h')
    and not exists (
      select 1 from public.bookings b
      where b.id = o.booking_id
        and b.status in ('pending', 'confirmed')
        and b.starts_at > now()
    );

  /* Клиенту некуда писать: нет Telegram с разрешением на сообщения. */
  update public.notification_outbox o
  set status = 'skipped', last_error = 'no_channel'
  where o.status = 'pending'
    and o.scheduled_for <= now()
    and o.recipient = 'client'
    and not exists (
      select 1 from public.client_identities ci
      where ci.client_id = o.client_id
        and ci.channel = 'telegram'
        and ci.can_message
    );

  with picked as (
    select o.id
    from public.notification_outbox o
    where o.status = 'pending' and o.scheduled_for <= now()
    order by o.scheduled_for
    limit p_limit
    for update skip locked
  ),
  leased as (
    update public.notification_outbox o
    set attempts = o.attempts + 1,
        scheduled_for = now() + interval '5 minutes'
    from picked
    where o.id = picked.id
    returning o.*
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', l.id,
    'kind', l.kind,
    'recipient', l.recipient,
    'channel', l.channel,
    'attempts', l.attempts,
    'booking_id', l.booking_id,
    'buttons', public.notification_keyboard(l.kind, l.booking_id),
    'chat_id', case
      when l.recipient = 'owner' then b.owner_telegram_id::text
      else (
        select ci.external_id
        from public.client_identities ci
        where ci.client_id = l.client_id
          and ci.channel = 'telegram'
          and ci.can_message
        order by ci.created_at
        limit 1
      )
    end,
    'body', (
      select case when t.is_enabled then t.body else null end
      from public.notification_templates t
      where t.kind = l.kind
        and t.channel = l.channel
        and t.locale = b.locale
        and (
          (t.business_id = l.business_id and public.has_feature(l.business_id, 'reminders_templates'))
          or t.business_id is null
        )
      -- Choose the business override before the global default even when it is disabled.
      -- A disabled override returns a null body and the worker marks the outbox row skipped.
      order by (t.business_id is null)
      limit 1
    ),
    'vars', jsonb_build_object(
      'client_name', coalesce(bk.client_name, ''),
      'business_name', b.name,
      'date', to_char(bk.starts_at at time zone b.timezone, 'DD.MM.YYYY'),
      'time', to_char(bk.starts_at at time zone b.timezone, 'HH24:MI'),
      'services', coalesce((
        select string_agg(i.service_title, ', ' order by i.service_title)
        from public.booking_items i
        where i.booking_id = bk.id
      ), ''),
      'total_price', trim(to_char(bk.total_price, 'FM999999990.00')) || ' ' || b.currency,
      'delay', coalesce(l.payload ->> 'delay_minutes', '')
    )
  )), '[]'::jsonb)
  into v_result
  from leased l
  join public.businesses b on b.id = l.business_id
  left join public.bookings bk on bk.id = l.booking_id;

  return v_result;
end;
$function$;
