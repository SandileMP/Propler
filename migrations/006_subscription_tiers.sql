alter table subscriptions add column if not exists tier text not null default 'base';
alter table subscriptions add column if not exists entitlements jsonb not null default '[]'::jsonb;
alter table subscriptions add column if not exists upgraded_at timestamptz;
alter table registration_applications add column if not exists subscription_tier text;
alter table orders add column if not exists subscription_tier text;

update subscriptions
set entitlements = '["annual_return","beneficial_ownership","reminders","bee"]'::jsonb
where tier = 'base' and entitlements = '[]'::jsonb;
