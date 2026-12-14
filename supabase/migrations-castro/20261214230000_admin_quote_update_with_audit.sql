-- Castro BBQ Core: atualização administrativa de pedido + auditoria atômicas.
-- Projeto alvo: lwdjkyjnuciggnczfxac.
-- Proposta versionada; não aplicar em produção sem aprovação explícita.

create or replace function public.admin_update_quote_and_audit(
  p_quote_id uuid,
  p_actor_subject text,
  p_action text,
  p_status text,
  p_quoted_value numeric,
  p_observations text
)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  v_updated_id uuid;
begin
  if p_quote_id is null or p_actor_subject is null or pg_catalog.btrim(p_actor_subject) = '' then
    raise exception using errcode = '22023', message = 'invalid quote audit identity';
  end if;

  if p_action = 'status' then
    if p_status is null or not (p_status = any (array[
      'em_analise', 'orcamento', 'aguardando_sinal', 'confirmada',
      'concluida', 'cancelada', 'recusada'
    ])) then
      raise exception using errcode = '22023', message = 'invalid quote status';
    end if;

    update public.castro_quote_requests
       set status = p_status,
           updated_at = pg_catalog.now()
     where id = p_quote_id
     returning id into v_updated_id;

    if v_updated_id is null then
      return false;
    end if;

    insert into public.castro_audit_log (
      actor_subject, action, entity_type, entity_id, details
    ) values (
      p_actor_subject,
      'quote.status',
      'quote_request',
      v_updated_id::text,
      pg_catalog.jsonb_build_object('status', p_status)
    );

  elsif p_action = 'budget' then
    if p_quoted_value is not null and (p_quoted_value < 0 or p_quoted_value > 1000000) then
      raise exception using errcode = '22023', message = 'invalid quoted value';
    end if;
    if p_observations is not null and pg_catalog.char_length(p_observations) > 2000 then
      raise exception using errcode = '22023', message = 'invalid observations';
    end if;

    update public.castro_quote_requests
       set quoted_value = p_quoted_value,
           observations = p_observations,
           updated_at = pg_catalog.now()
     where id = p_quote_id
     returning id into v_updated_id;

    if v_updated_id is null then
      return false;
    end if;

    insert into public.castro_audit_log (
      actor_subject, action, entity_type, entity_id, details
    ) values (
      p_actor_subject,
      'quote.budget',
      'quote_request',
      v_updated_id::text,
      pg_catalog.jsonb_build_object('has_value', p_quoted_value is not null)
    );

  else
    raise exception using errcode = '22023', message = 'invalid quote action';
  end if;

  return true;
end;
$function$;

revoke all on function public.admin_update_quote_and_audit(uuid, text, text, text, numeric, text)
  from public, anon, authenticated;
grant execute on function public.admin_update_quote_and_audit(uuid, text, text, text, numeric, text)
  to service_role;
