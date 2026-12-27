create table if not exists company_members (
  id uuid primary key,
  company_id uuid not null references companies (id),
  customer_id uuid not null references customers (id),
  person_id uuid references people (id),
  role text not null,
  created_at timestamptz not null default now()
);

create table if not exists public_holidays (
  holiday_on date primary key,
  name text not null
);

create table if not exists app_runtime_keys (
  name text primary key,
  value text not null,
  created_at timestamptz not null default now()
);

alter table registration_applications add column if not exists contact_verified boolean not null default false;
alter table registration_applications add column if not exists reservation_number text not null default '';
alter table registration_applications add column if not exists current_step text not null default 'eligibility';
alter table registration_applications add column if not exists approved_data_version integer;

alter table shareholdings add column if not exists person_id uuid references people (id);

alter table beneficial_owners add column if not exists id_ciphertext text not null default '';
alter table beneficial_owners add column if not exists citizenship text not null default 'ZA';
alter table beneficial_owners add column if not exists email text not null default '';
alter table beneficial_owners add column if not exists mobile text not null default '';
alter table beneficial_owners add column if not exists residential_address text not null default '';
alter table beneficial_owners add column if not exists birth_date date;
alter table beneficial_owners add column if not exists share_count integer not null default 0;

alter table person_kyc add column if not exists business_purpose text not null default '';
alter table person_kyc add column if not exists source_of_funds text not null default '';
alter table person_kyc add column if not exists pep boolean not null default false;
alter table person_kyc add column if not exists acting_for_other boolean not null default false;
alter table person_kyc add column if not exists risk_rating text not null default '';
alter table person_kyc add column if not exists reviewed_by text;

alter table consents add column if not exists invalidated_at timestamptz;

alter table compliance_tasks add column if not exists data_version integer not null default 1;
alter table compliance_tasks add column if not exists approved_version integer;

alter table orders add column if not exists cor_document_id uuid;
alter table filing_records add column if not exists fee_cents integer not null default 0;

create index if not exists company_members_company_idx on company_members (company_id);
create index if not exists company_members_customer_idx on company_members (customer_id);

insert into public_holidays (holiday_on, name) values
  ('2026-01-01', 'New Year''s Day'),
  ('2026-03-21', 'Human Rights Day'),
  ('2026-04-03', 'Good Friday'),
  ('2026-04-06', 'Family Day'),
  ('2026-04-27', 'Freedom Day'),
  ('2026-05-01', 'Workers'' Day'),
  ('2026-06-16', 'Youth Day'),
  ('2026-08-09', 'National Women''s Day'),
  ('2026-08-10', 'National Women''s Day observed'),
  ('2026-09-24', 'Heritage Day'),
  ('2026-12-16', 'Day of Reconciliation'),
  ('2026-12-25', 'Christmas Day'),
  ('2026-12-26', 'Day of Goodwill'),
  ('2027-01-01', 'New Year''s Day'),
  ('2027-03-21', 'Human Rights Day'),
  ('2027-03-22', 'Human Rights Day observed'),
  ('2027-03-26', 'Good Friday'),
  ('2027-03-29', 'Family Day'),
  ('2027-04-27', 'Freedom Day'),
  ('2027-05-01', 'Workers'' Day'),
  ('2027-06-16', 'Youth Day'),
  ('2027-08-09', 'National Women''s Day'),
  ('2027-09-24', 'Heritage Day'),
  ('2027-12-16', 'Day of Reconciliation'),
  ('2027-12-25', 'Christmas Day'),
  ('2027-12-26', 'Day of Goodwill'),
  ('2027-12-27', 'Day of Goodwill observed')
on conflict (holiday_on) do nothing;

update orders set status = 'ready_for_filing' where sample = true and status in ('queued', 'claimed');
update order_events set status = 'ready_for_filing' where status in ('queued', 'claimed');
