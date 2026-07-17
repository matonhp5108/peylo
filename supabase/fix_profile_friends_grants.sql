-- Apply this file to an existing Peylo database after schema.sql was already run.
-- RLS policies still limit every authenticated user to the rows they may access.

grant usage on schema public to authenticated, service_role;

grant select, update on public.profiles to authenticated;
grant select, insert, update on public.friendships to authenticated;
grant select, insert, update, delete on public.lesson_progress,
  public.user_achievements, public.daily_activity, public.daily_quests,
  public.user_mastery, public.lesson_reviews, public.question_history
  to authenticated;
grant select on public.user_hearts, public.achievements, public.units,
  public.concepts, public.lessons, public.questions, public.quest_templates
  to authenticated;

grant all privileges on public.units, public.concepts, public.lessons,
  public.questions, public.generation_jobs, public.user_hearts,
  public.quest_templates, public.daily_quests, public.user_mastery,
  public.lesson_reviews, public.question_history, public.lesson_progress,
  public.achievements, public.user_achievements, public.daily_activity,
  public.friendships, public.profiles to service_role;

grant execute on function public.regenerate_hearts(uuid) to authenticated;
grant execute on function public.spend_hearts(uuid, integer) to authenticated;
grant execute on function public.complete_recovery_review(uuid) to authenticated;

insert into public.profiles (id, display_name, avatar_url)
select
  id,
  coalesce(
    raw_user_meta_data ->> 'full_name',
    raw_user_meta_data ->> 'name',
    'Peylo learner'
  ),
  coalesce(
    raw_user_meta_data ->> 'avatar_url',
    raw_user_meta_data ->> 'picture'
  )
from auth.users
on conflict (id) do nothing;

insert into public.user_hearts (user_id)
select id from public.profiles
on conflict (user_id) do nothing;
