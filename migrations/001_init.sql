create table customers (
  id uuid primary key,
  owner_sub text not null,
  stage text not null,
  email text not null default '',
  display_name text not null default '',
  created_at timestamptz not null default now(),
  unique (owner_sub, stage)
);

create table checkout_drafts (
  id uuid primary key,
  customer_id uuid not null references customers (id),
  step text not null default 'names',
  with_name boolean not null default true,
  names jsonb not null default '[]'::jsonb,
  business_activity text not null default '',
  directors jsonb not null default '[]'::jsonb,
  shareholders jsonb not null default '[]'::jsonb,
  registered_address text not null default '',
  contact_email text not null default '',
  contact_mobile text not null default '',
  contact_verified boolean not null default false,
  add_compliance boolean not null default false,
  email_users integer not null default 0,
  add_domain boolean not null default false,
  domain_name text not null default '',
  accepted_terms boolean not null default false,
  marketing_opt_in boolean not null default false,
  updated_at timestamptz not null default now()
);

create table companies (
  id uuid primary key,
  customer_id uuid not null references customers (id),
  legal_name text not null,
  registration_number text,
  incorporated_on date,
  status text not null,
  sample boolean not null default false,
  created_at timestamptz not null default now()
);

create table orders (
  id uuid primary key,
  customer_id uuid not null references customers (id),
  company_id uuid references companies (id),
  kind text not null,
  status text not null,
  with_name boolean not null default true,
  amount_cents integer not null,
  currency text not null default 'ZAR',
  fee_lines jsonb not null default '[]'::jsonb,
  payload jsonb not null default '{}'::jsonb,
  sample boolean not null default false,
  claimed_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table payments (
  id uuid primary key,
  order_id uuid not null references orders (id),
  provider text not null,
  provider_reference text not null,
  status text not null,
  amount_cents integer not null,
  currency text not null default 'ZAR',
  raw_event_key text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table documents (
  id uuid primary key,
  customer_id uuid not null references customers (id),
  order_id uuid references orders (id),
  company_id uuid references companies (id),
  kind text not null,
  filename text not null,
  mime text not null,
  byte_size integer not null,
  content bytea not null,
  uploaded_by text not null,
  created_at timestamptz not null default now()
);

create table kyc_checks (
  id uuid primary key,
  order_id uuid not null references orders (id),
  subject_name text not null,
  id_kind text not null,
  id_hint text not null,
  status text not null,
  provider text not null,
  reference text not null,
  created_at timestamptz not null default now()
);

create table compliance_items (
  id uuid primary key,
  company_id uuid not null references companies (id),
  kind text not null,
  title text not null,
  due_on date not null,
  status text not null,
  notes text not null default '',
  sample boolean not null default false
);

create table reminder_preferences (
  customer_id uuid primary key references customers (id),
  email_reminders boolean not null default true,
  whatsapp_reminders boolean not null default false
);

create table email_orders (
  id uuid primary key,
  customer_id uuid not null references customers (id),
  order_id uuid references orders (id),
  domain_name text not null,
  mailbox_count integer not null,
  status text not null,
  dns_notes text not null default '',
  sample boolean not null default false,
  created_at timestamptz not null default now()
);

create table operator_notes (
  id uuid primary key,
  order_id uuid not null references orders (id),
  author_sub text not null,
  body text not null,
  created_at timestamptz not null default now()
);

create table audit_events (
  id uuid primary key,
  order_id uuid references orders (id),
  actor_sub text not null,
  action text not null,
  detail text not null default '',
  created_at timestamptz not null default now()
);

create table order_events (
  id uuid primary key,
  order_id uuid not null references orders (id),
  status text not null,
  label text not null,
  created_at timestamptz not null default now()
);

create index orders_customer_idx on orders (customer_id, created_at desc);
create index orders_status_idx on orders (status, created_at);
create index companies_customer_idx on companies (customer_id);
create index documents_customer_idx on documents (customer_id);
create index compliance_company_idx on compliance_items (company_id, due_on);
create index audit_order_idx on audit_events (order_id, created_at);
