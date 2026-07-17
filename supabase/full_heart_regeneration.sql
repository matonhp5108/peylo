alter table public.user_hearts
  alter column current_hearts set default 10,
  alter column max_hearts set default 10;

update public.user_hearts
set current_hearts = 10,
    max_hearts = 10,
    last_regeneration_at = now(),
    updated_at = now();

create or replace function public.regenerate_hearts(p_user_id uuid)
returns public.user_hearts
language plpgsql
security definer
set search_path = public
as $$
declare
  heart_row public.user_hearts;
  regeneration_steps integer;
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

  regeneration_steps := floor(
    extract(epoch from (now() - heart_row.last_regeneration_at)) / 600
  );

  if regeneration_steps > 0
    and heart_row.current_hearts < heart_row.max_hearts then
    update public.user_hearts
    set current_hearts = least(
          max_hearts,
          current_hearts + regeneration_steps
        ),
        last_regeneration_at = case
          when current_hearts + regeneration_steps >= max_hearts then now()
          else last_regeneration_at + regeneration_steps * interval '10 minutes'
        end,
        updated_at = now()
    where user_id = p_user_id
    returning * into heart_row;
  end if;

  return heart_row;
end;
$$;

grant execute on function public.regenerate_hearts(uuid) to authenticated;

create or replace function public.spend_hearts(p_user_id uuid, p_amount integer default 1)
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

  if p_amount < 1 then
    raise exception 'Heart amount must be positive';
  end if;

  heart_row := public.regenerate_hearts(p_user_id);

  update public.user_hearts
  set current_hearts = greatest(0, current_hearts - p_amount),
      last_regeneration_at = case
        when current_hearts = max_hearts then now()
        else last_regeneration_at
      end,
      updated_at = now()
  where user_id = p_user_id
  returning * into heart_row;

  return heart_row;
end;
$$;

grant execute on function public.spend_hearts(uuid, integer) to authenticated;
drop function if exists public.complete_recovery_review(uuid);
