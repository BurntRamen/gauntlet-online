-- PostgREST retries SQLSTATE 40001 as a serialization failure. A rejected
-- account revision must instead surface as HTTP 409 so the caller can reload.
create or replace function public.guard_gauntlet_account_stats()
returns trigger language plpgsql security invoker set search_path = '' as $$
declare previous_revision bigint;
begin
  previous_revision := coalesce((old.stats->>'_accountRevision')::bigint, 0);
  if coalesce((new.stats->>'_accountRevision')::bigint, 0) <> previous_revision then
    raise exception 'Account data changed. Refresh and retry; no changes were saved.' using errcode = 'PT409';
  end if;
  new.stats := jsonb_set(coalesce(new.stats, '{}'::jsonb), '{_accountRevision}', to_jsonb(previous_revision + 1));
  return new;
end;
$$;
