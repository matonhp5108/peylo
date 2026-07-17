create or replace function public.regenerate_hearts(p_user_id uuid)
returns public.user_hearts
language plpgsql
security definer
set search_path = public
as $$
declare
  heart_row public.user_hearts;
begin
  if auth.uid() is distinct from p_user_id then
    raise exception 'Not authorized';
  end if;

  insert into public.user_hearts(user_id)
  values (p_user_id)
  on conflict (user_id) do nothing;

  select * into heart_row
  from public.user_hearts
  where user_id = p_user_id
  for update;

  if now() - heart_row.last_regeneration_at >= interval '1 hour'
    and heart_row.current_hearts < heart_row.max_hearts then
    update public.user_hearts
    set current_hearts = max_hearts,
        last_regeneration_at = now(),
        updated_at = now()
    where user_id = p_user_id
    returning * into heart_row;
  end if;

  return heart_row;
end;
$$;

grant execute on function public.regenerate_hearts(uuid) to authenticated;
drop function if exists public.complete_recovery_review(uuid);
