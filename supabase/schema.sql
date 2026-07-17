create extension if not exists "uuid-ossp";

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text check (display_name is null or char_length(display_name) between 2 and 40),
  username text unique check (username is null or username ~ '^[a-z0-9_]{3,20}$'),
  avatar_url text,
  total_xp integer not null default 0 check (total_xp >= 0),
  current_streak integer not null default 0 check (current_streak >= 0),
  longest_streak integer not null default 0 check (longest_streak >= 0),
  streak_freezes integer not null default 0 check (streak_freezes >= 0),
  level integer not null default 1 check (level >= 1),
  skill_level text check (skill_level in ('beginner', 'intermediate', 'advanced')),
  referral_source text,
  onboarding_completed boolean not null default false,
  last_activity_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.units (
  id text primary key,
  category text not null,
  title text not null,
  description text not null default '',
  position integer not null check (position >= 0),
  difficulty integer not null default 1 check (difficulty between 1 and 5),
  is_review_required boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.concepts (
  id text primary key,
  unit_id text not null references public.units(id) on delete cascade,
  title text not null,
  category text not null,
  difficulty integer not null check (difficulty between 1 and 5),
  prerequisites text[] not null default '{}',
  tags text[] not null default '{}',
  position integer not null check (position >= 0),
  created_at timestamptz not null default now(),
  unique(unit_id, title)
);

create table public.lessons (
  id text primary key,
  concept_id text references public.concepts(id) on delete cascade,
  unit_id text not null references public.units(id) on delete cascade,
  title text not null,
  kind text not null default 'concept'
    check (kind in ('concept', 'review', 'challenge', 'recovery')),
  status text not null default 'needs_questions'
    check (status in ('needs_questions', 'generating', 'ready', 'failed')),
  target_question_count integer not null default 10 check (target_question_count > 0),
  approved_question_count integer not null default 0 check (approved_question_count >= 0),
  position integer not null check (position >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.questions (
  id uuid primary key default uuid_generate_v4(),
  lesson_id text not null references public.lessons(id) on delete cascade,
  concept_id text not null references public.concepts(id) on delete cascade,
  type text not null check (
    type in ('recognition', 'understanding', 'application', 'calculation', 'scenario', 'challenge', 'review')
  ),
  difficulty integer not null check (difficulty between 1 and 5),
  question_text text not null,
  choices jsonb not null,
  correct_answer text not null,
  explanation text not null default '',
  source text not null check (source in ('ai', 'programmed')),
  validation_status text not null default 'pending'
    check (validation_status in ('pending', 'approved', 'rejected')),
  rejection_reasons text[] not null default '{}',
  calculation_payload jsonb,
  fingerprint text not null unique,
  created_at timestamptz not null default now(),
  check (jsonb_typeof(choices) = 'array'),
  check (jsonb_array_length(choices) = 4)
);

create table public.generation_jobs (
  id uuid primary key default uuid_generate_v4(),
  lesson_id text not null references public.lessons(id) on delete cascade,
  status text not null default 'queued'
    check (status in ('queued', 'running', 'completed', 'failed')),
  requested_count integer not null check (requested_count > 0),
  generated_count integer not null default 0 check (generated_count >= 0),
  attempts integer not null default 0 check (attempts >= 0),
  last_error text,
  locked_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

create unique index generation_jobs_active_lesson_idx
  on public.generation_jobs(lesson_id)
  where status in ('queued', 'running');

create table public.user_hearts (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  current_hearts integer not null default 5 check (current_hearts >= 0),
  max_hearts integer not null default 5 check (max_hearts > 0),
  last_regeneration_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (current_hearts <= max_hearts)
);

create table public.quest_templates (
  id text primary key,
  title text not null,
  description text not null,
  metric text not null check (
    metric in (
      'lessons_completed', 'xp_earned', 'correct_answers', 'high_accuracy_lessons',
      'reviews_completed', 'calculator_questions', 'new_concepts', 'streak_maintained',
      'unit_reviews', 'weak_concepts_mastered', 'practice_minutes',
      'challenge_lessons', 'no_heart_loss_lessons'
    )
  ),
  target integer not null check (target > 0),
  created_at timestamptz not null default now()
);

create table public.daily_quests (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  quest_date date not null,
  template_id text not null references public.quest_templates(id),
  progress integer not null default 0 check (progress >= 0),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  unique(user_id, quest_date, template_id)
);

create table public.user_mastery (
  user_id uuid not null references public.profiles(id) on delete cascade,
  concept_id text not null references public.concepts(id) on delete cascade,
  mastery numeric(5,2) not null default 0 check (mastery between 0 and 100),
  accuracy numeric(5,2) not null default 0 check (accuracy between 0 and 100),
  attempts integer not null default 0 check (attempts >= 0),
  correct_attempts integer not null default 0 check (correct_attempts >= 0),
  last_seen timestamptz,
  next_review_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key(user_id, concept_id)
);

create table public.lesson_reviews (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  lesson_id text not null references public.lessons(id) on delete cascade,
  score integer not null check (score between 0 and 100),
  passed boolean not null,
  missed_question_ids uuid[] not null default '{}',
  completed_at timestamptz not null default now()
);

create table public.question_history (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  lesson_id text not null references public.lessons(id) on delete cascade,
  concept_id text not null references public.concepts(id) on delete cascade,
  correct boolean not null,
  response_time_ms integer check (response_time_ms >= 0),
  answered_at timestamptz not null default now()
);

create table public.lesson_progress (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  lesson_id text not null,
  status text not null default 'started' check (status in ('started', 'completed', 'mastered')),
  score integer check (score between 0 and 100),
  attempts integer not null default 1,
  xp_earned integer not null default 0,
  completed_at timestamptz,
  unique(user_id, lesson_id)
);

create table public.achievements (
  id text primary key,
  title text not null,
  description text not null,
  xp_reward integer not null default 0
);

create table public.user_achievements (
  user_id uuid not null references public.profiles(id) on delete cascade,
  achievement_id text not null references public.achievements(id) on delete cascade,
  unlocked_at timestamptz not null default now(),
  primary key(user_id, achievement_id)
);

create table public.daily_activity (
  user_id uuid not null references public.profiles(id) on delete cascade,
  activity_date date not null default current_date,
  xp_earned integer not null default 0,
  lessons_completed integer not null default 0,
  perfect_answers integer not null default 0,
  primary key(user_id, activity_date)
);

create table public.friendships (
  id uuid primary key default uuid_generate_v4(),
  requester_id uuid not null references public.profiles(id) on delete cascade,
  addressee_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at timestamptz not null default now(),
  unique(requester_id, addressee_id),
  check (requester_id != addressee_id)
);

create table public.affiliate_invitations (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  eligible_date date not null default current_date,
  selected boolean not null,
  shown_at timestamptz,
  created_at timestamptz not null default now(),
  unique(user_id)
);

create table public.affiliate_accounts (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  code text not null unique check (code ~ '^[A-Z0-9-]{6,32}$'),
  full_name text not null,
  payout_email text not null,
  promotion_details text not null,
  status text not null default 'active' check (status in ('active', 'paused', 'closed')),
  stripe_connect_account_id text unique,
  connect_status text not null default 'pending'
    check (connect_status in ('pending', 'active', 'restricted')),
  lifetime_earnings_cents integer not null default 0 check (lifetime_earnings_cents >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.affiliate_referrals (
  id uuid primary key default uuid_generate_v4(),
  affiliate_account_id uuid not null references public.affiliate_accounts(id),
  subscriber_user_id uuid not null unique references public.profiles(id) on delete cascade,
  stripe_subscription_id text not null unique,
  status text not null default 'active' check (status in ('active', 'cancelled')),
  created_at timestamptz not null default now()
);

create table public.affiliate_commissions (
  id uuid primary key default uuid_generate_v4(),
  referral_id uuid not null references public.affiliate_referrals(id),
  stripe_invoice_id text not null unique,
  stripe_transfer_id text unique,
  transfer_error text,
  amount_cents integer not null default 100 check (amount_cents = 100),
  currency text not null default 'cad' check (currency = 'cad'),
  status text not null default 'pending' check (status in ('pending', 'transferred', 'paid', 'void')),
  earned_at timestamptz not null default now(),
  paid_at timestamptz
);

create or replace function public.increment_affiliate_earnings()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  update public.affiliate_accounts
  set lifetime_earnings_cents = lifetime_earnings_cents + new.amount_cents,
      updated_at = now()
  where id = (
    select affiliate_account_id
    from public.affiliate_referrals
    where id = new.referral_id
  );
  return new;
end;
$$;

create trigger on_affiliate_commission_created
  after insert on public.affiliate_commissions
  for each row execute procedure public.increment_affiliate_earnings();

alter table public.profiles enable row level security;
alter table public.units enable row level security;
alter table public.concepts enable row level security;
alter table public.lessons enable row level security;
alter table public.questions enable row level security;
alter table public.generation_jobs enable row level security;
alter table public.user_hearts enable row level security;
alter table public.quest_templates enable row level security;
alter table public.daily_quests enable row level security;
alter table public.user_mastery enable row level security;
alter table public.lesson_reviews enable row level security;
alter table public.question_history enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.user_achievements enable row level security;
alter table public.daily_activity enable row level security;
alter table public.friendships enable row level security;
alter table public.affiliate_invitations enable row level security;
alter table public.affiliate_accounts enable row level security;
alter table public.affiliate_referrals enable row level security;
alter table public.affiliate_commissions enable row level security;

grant usage on schema public to authenticated, service_role;
grant select on public.units, public.concepts, public.lessons, public.questions,
  public.quest_templates to authenticated;
grant select on public.profiles to authenticated;
grant update (
  display_name, username, avatar_url, total_xp, current_streak,
  longest_streak, streak_freezes, level, skill_level, referral_source,
  onboarding_completed, last_activity_date, updated_at
) on public.profiles to authenticated;
grant select, insert, update on public.friendships to authenticated;
grant select, insert, update, delete on public.lesson_progress,
  public.user_achievements, public.daily_activity, public.daily_quests,
  public.user_mastery, public.lesson_reviews, public.question_history
  to authenticated;
grant select on public.user_hearts, public.achievements to authenticated;
grant all privileges on public.units, public.concepts, public.lessons,
  public.questions, public.generation_jobs, public.user_hearts,
  public.quest_templates, public.daily_quests, public.user_mastery,
  public.lesson_reviews, public.question_history, public.lesson_progress,
  public.achievements, public.user_achievements, public.daily_activity,
  public.friendships, public.profiles to service_role;
grant all privileges on public.affiliate_invitations, public.affiliate_accounts,
  public.affiliate_referrals, public.affiliate_commissions to service_role;

create policy "Users can view their profile" on public.profiles
  for select using (auth.uid() = id);
create policy "Users can view friend profiles" on public.profiles
  for select using (
    auth.uid() = id
    or exists (
      select 1 from public.friendships f
      where f.status = 'accepted'
        and (
          (f.requester_id = auth.uid() and f.addressee_id = profiles.id)
          or (f.addressee_id = auth.uid() and f.requester_id = profiles.id)
        )
    )
  );
create policy "Users can search profiles by username" on public.profiles
  for select using (onboarding_completed = true);
create policy "Users can update their profile" on public.profiles
  for update using (auth.uid() = id);
create policy "Authenticated users can view units" on public.units
  for select to authenticated using (true);
create policy "Authenticated users can view concepts" on public.concepts
  for select to authenticated using (true);
create policy "Authenticated users can view ready lessons" on public.lessons
  for select to authenticated using (status = 'ready');
create policy "Authenticated users can view approved questions" on public.questions
  for select to authenticated using (validation_status = 'approved');
create policy "Users can view their hearts" on public.user_hearts
  for select using (auth.uid() = user_id);
create policy "Users can view quest templates" on public.quest_templates
  for select to authenticated using (true);
create policy "Users can manage their daily quests" on public.daily_quests
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can manage their mastery" on public.user_mastery
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can manage their lesson reviews" on public.lesson_reviews
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can manage their question history" on public.question_history
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can manage lesson progress" on public.lesson_progress
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can view achievements" on public.user_achievements
  for select using (auth.uid() = user_id);
create policy "Users can insert achievements" on public.user_achievements
  for insert with check (auth.uid() = user_id);
create policy "Users can view activity" on public.daily_activity
  for select using (auth.uid() = user_id);
create policy "Users can manage activity" on public.daily_activity
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can view friendships" on public.friendships
  for select using (auth.uid() = requester_id or auth.uid() = addressee_id);
create policy "Users can send friend requests" on public.friendships
  for insert with check (auth.uid() = requester_id);
create policy "Users can respond to friend requests" on public.friendships
  for update using (auth.uid() = addressee_id);

insert into public.achievements (id, title, description, xp_reward) values
  ('first-deposit', 'First Deposit', 'Complete your first lesson', 25),
  ('week-strong', 'Week Strong', 'Reach a 7 day streak', 50),
  ('budget-boss', 'Budget Boss', 'Master the Foundations unit', 100),
  ('credit-climber', 'Credit Climber', 'Finish all Banking lessons', 100),
  ('market-mind', 'Market Mind', 'Complete investing lessons', 150),
  ('money-marathon', 'Money Marathon', 'Earn 10,000 total XP', 200)
on conflict (id) do nothing;

insert into public.quest_templates (id, title, description, metric, target) values
  ('complete-2-lessons', 'Lesson pair', 'Complete 2 lessons', 'lessons_completed', 2),
  ('complete-3-lessons', 'Lesson sprint', 'Complete 3 lessons', 'lessons_completed', 3),
  ('earn-100-xp', 'XP builder', 'Earn 100 XP', 'xp_earned', 100),
  ('earn-250-xp', 'XP explorer', 'Earn 250 XP', 'xp_earned', 250),
  ('answer-20-correct', 'Sharp answers', 'Answer 20 questions correctly', 'correct_answers', 20),
  ('accuracy-90', 'Precision', 'Finish a lesson with at least 90% accuracy', 'high_accuracy_lessons', 1),
  ('complete-review', 'Review day', 'Complete a review', 'reviews_completed', 1),
  ('calculator-question', 'Number sense', 'Complete a calculator question', 'calculator_questions', 1),
  ('learn-concept', 'New territory', 'Learn a new concept', 'new_concepts', 1),
  ('maintain-streak', 'Keep it going', 'Maintain your streak', 'streak_maintained', 1),
  ('unit-review', 'Unit check', 'Complete a unit review', 'unit_reviews', 1),
  ('master-weak-concept', 'Comeback', 'Master a weak concept', 'weak_concepts_mastered', 1),
  ('practice-10-minutes', 'Focused practice', 'Practice for 10 minutes', 'practice_minutes', 10),
  ('challenge-lesson', 'Take the challenge', 'Complete a challenge lesson', 'challenge_lessons', 1),
  ('no-heart-loss', 'Clean run', 'Finish a lesson without losing a heart', 'no_heart_loss_lessons', 1)
on conflict (id) do nothing;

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

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', 'Peylo learner'),
    new.raw_user_meta_data ->> 'avatar_url'
  );
  insert into public.user_hearts (user_id) values (new.id);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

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
