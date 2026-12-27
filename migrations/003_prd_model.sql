create table people (
  id uuid primary key,
  customer_id uuid not null references customers (id),
  full_name text not null,
  surname text not null default '',
  id_ciphertext text not null default '',
  id_hint text not null default '',
  citizenship text not null default 'ZA',
  email text not null default '',
  mobile text not null default '',
  residential_address text not null default '',
  postal_address text not null default '',
  synthetic boolean not null default true,
  created_at timestamptz not null default now()
);

create table registration_applications (
  id uuid primary key,
  customer_id uuid not null references customers (id),
  status text not null default 'draft',
  resume_status text,
  exception_reason text not null default '',
  with_name boolean not null default true,
  names jsonb not null default '[]'::jsonb,
  fallback text not null default '',
  eligibility jsonb not null default '{}'::jsonb,
  company_details jsonb not null default '{}'::jsonb,
  price_snapshot jsonb not null default '{}'::jsonb,
  data_version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table application_people (
  application_id uuid not null references registration_applications (id),
  person_id uuid not null references people (id),
  role text not null,
  primary key (application_id, person_id, role)
);

create table shareholdings (
  id uuid primary key,
  application_id uuid not null references registration_applications (id),
  holder_name text not null,
  share_count integer not null,
  synthetic boolean not null default true
);

create table beneficial_owners (
  id uuid primary key,
  application_id uuid not null references registration_applications (id),
  full_name text not null,
  id_hint text not null default '',
  control_basis text not null default 'shares',
  synthetic boolean not null default true
);

create table consents (
  id uuid primary key,
  application_id uuid not null references registration_applications (id),
  person_id uuid references people (id),
  kind text not null,
  signer text not null,
  document_version text not null,
  content_hash text not null,
  signed_at timestamptz not null default now()
);

create table mandates (
  id uuid primary key,
  application_id uuid not null references registration_applications (id),
  filing_types text not null,
  signer text not null,
  document_version text not null,
  content_hash text not null,
  signed_at timestamptz not null default now()
);

create table invitations (
  id uuid primary key,
  application_id uuid not null references registration_applications (id),
  person_id uuid not null references people (id),
  token_hash text not null unique,
  expires_at timestamptz not null,
  completed_at timestamptz
);

create table order_lines (
  id uuid primary key,
  order_id uuid not null references orders (id),
  code text not null,
  label text not null,
  amount_cents integer not null
);

create table refunds (
  id uuid primary key,
  payment_id uuid not null references payments (id),
  amount_cents integer not null,
  status text not null,
  reason text not null default '',
  approved_by text,
  created_at timestamptz not null default now()
);

create table subscriptions (
  id uuid primary key,
  customer_id uuid not null references customers (id),
  company_id uuid not null references companies (id),
  status text not null,
  price_cents integer not null,
  created_at timestamptz not null default now()
);

create table compliance_tasks (
  id uuid primary key,
  company_id uuid not null references companies (id),
  order_id uuid references orders (id),
  kind text not null,
  status text not null,
  due_on date,
  assignee_sub text,
  lock_token text,
  customer_note text not null default '',
  internal_note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table filing_records (
  id uuid primary key,
  task_id uuid not null references compliance_tasks (id),
  method text not null,
  portal text not null,
  submitted_at timestamptz,
  authority_reference text not null default '',
  fee_cents integer not null default 0,
  staff_minutes integer not null default 0,
  proof_document_id uuid,
  actor_sub text not null,
  created_at timestamptz not null default now()
);

create table domains (
  id uuid primary key,
  customer_id uuid not null references customers (id),
  company_id uuid references companies (id),
  domain_name text not null,
  status text not null,
  registrant_name text not null default '',
  created_at timestamptz not null default now()
);

create table mailboxes (
  id uuid primary key,
  domain_id uuid not null references domains (id),
  local_part text not null,
  display_name text not null default '',
  status text not null
);

create table notifications (
  id uuid primary key,
  customer_id uuid not null references customers (id),
  channel text not null,
  template text not null,
  body text not null,
  created_at timestamptz not null default now()
);

create table privacy_requests (
  id uuid primary key,
  customer_id uuid not null references customers (id),
  kind text not null,
  status text not null default 'received',
  created_at timestamptz not null default now()
);

alter table orders add column if not exists application_id uuid;
alter table orders add column if not exists resume_status text;
alter table orders add column if not exists exception_reason text not null default '';
alter table orders add column if not exists price_snapshot jsonb not null default '{}'::jsonb;
alter table kyc_checks add column if not exists person_id uuid;
alter table kyc_checks add column if not exists kyc_status text not null default 'not_started';

create index registration_customer_idx on registration_applications (customer_id, updated_at desc);
create index compliance_tasks_status_idx on compliance_tasks (status, due_on);
