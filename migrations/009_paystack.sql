alter table payments add column if not exists authorization_url text not null default '';
alter table payments add column if not exists access_code text not null default '';
alter table payments add column if not exists authorization_code text not null default '';
alter table payments add column if not exists customer_email text not null default '';
alter table payments add column if not exists checkout_mode text not null default 'once';

alter table subscriptions add column if not exists paystack_subscription_code text not null default '';
alter table subscriptions add column if not exists paystack_email_token text not null default '';
alter table subscriptions add column if not exists paystack_plan_code text not null default '';
alter table subscriptions add column if not exists quantity integer not null default 1;
alter table subscriptions add column if not exists current_period_end timestamptz;
alter table subscriptions add column if not exists product_kind text not null default 'compliance';

create unique index if not exists payments_provider_reference_uidx on payments (provider_reference);

create table if not exists paystack_plans (
  code text primary key,
  plan_code text not null,
  amount_cents integer not null,
  interval text not null,
  updated_at timestamptz not null default now()
);

create table if not exists paystack_events (
  event_key text primary key,
  event_type text not null,
  reference text not null default '',
  processed_at timestamptz not null default now()
);

create table if not exists paystack_subscription_state (
  subscription_code text primary key,
  email_token text not null default '',
  plan_code text not null default '',
  customer_email text not null default '',
  status text not null default '',
  quantity integer not null default 1,
  updated_at timestamptz not null default now()
);
