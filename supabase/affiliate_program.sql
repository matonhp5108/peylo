create extension if not exists "uuid-ossp";

create table if not exists public.affiliate_invitations (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  eligible_date date not null default current_date,
  selected boolean not null,
  shown_at timestamptz,
  created_at timestamptz not null default now(),
  unique(user_id)
);

-- Older installs evaluated once per day. Collapse those rows to one lifetime
-- decision, preserving an invitation if any previous roll selected the user.
delete from public.affiliate_invitations older
using public.affiliate_invitations keeper
where older.user_id = keeper.user_id
  and (
    (not older.selected and keeper.selected)
    or (
      older.selected = keeper.selected
      and (
        older.created_at > keeper.created_at
        or (older.created_at = keeper.created_at and older.id > keeper.id)
      )
    )
  );

alter table public.affiliate_invitations
  drop constraint if exists affiliate_invitations_user_id_eligible_date_key;
alter table public.affiliate_invitations
  drop constraint if exists affiliate_invitations_user_id_key;
alter table public.affiliate_invitations
  add constraint affiliate_invitations_user_id_key unique (user_id);

create table if not exists public.affiliate_accounts (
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

create table if not exists public.affiliate_referrals (
  id uuid primary key default uuid_generate_v4(),
  affiliate_account_id uuid not null references public.affiliate_accounts(id),
  subscriber_user_id uuid not null unique references public.profiles(id) on delete cascade,
  stripe_subscription_id text not null unique,
  status text not null default 'active' check (status in ('active', 'cancelled')),
  created_at timestamptz not null default now()
);

create table if not exists public.affiliate_commissions (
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

alter table public.affiliate_accounts
  add column if not exists stripe_connect_account_id text,
  add column if not exists connect_status text not null default 'pending';
create unique index if not exists affiliate_accounts_stripe_connect_account_id_idx
  on public.affiliate_accounts(stripe_connect_account_id)
  where stripe_connect_account_id is not null;

alter table public.affiliate_commissions
  add column if not exists stripe_transfer_id text,
  add column if not exists transfer_error text;
create unique index if not exists affiliate_commissions_stripe_transfer_id_idx
  on public.affiliate_commissions(stripe_transfer_id)
  where stripe_transfer_id is not null;

alter table public.affiliate_commissions
  drop constraint if exists affiliate_commissions_status_check;
alter table public.affiliate_commissions
  add constraint affiliate_commissions_status_check
  check (status in ('pending', 'transferred', 'paid', 'void'));

alter table public.affiliate_accounts
  drop constraint if exists affiliate_accounts_connect_status_check;
alter table public.affiliate_accounts
  add constraint affiliate_accounts_connect_status_check
  check (connect_status in ('pending', 'active', 'restricted'));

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

drop trigger if exists on_affiliate_commission_created on public.affiliate_commissions;
create trigger on_affiliate_commission_created
  after insert on public.affiliate_commissions
  for each row execute procedure public.increment_affiliate_earnings();

alter table public.affiliate_invitations enable row level security;
alter table public.affiliate_accounts enable row level security;
alter table public.affiliate_referrals enable row level security;
alter table public.affiliate_commissions enable row level security;

grant all privileges on public.affiliate_invitations, public.affiliate_accounts,
  public.affiliate_referrals, public.affiliate_commissions to service_role;
