create table waitlist_entries (
  id uuid primary key,
  full_name text not null,
  email text not null,
  need text not null,
  launch_mode text not null,
  created_at timestamptz not null default now()
);

create table marketing_consents (
  id uuid primary key,
  email text not null,
  consent_text text not null,
  consented boolean not null,
  source text not null,
  created_at timestamptz not null default now()
);

create index waitlist_created_idx on waitlist_entries (created_at desc);
create index marketing_consents_email_idx on marketing_consents (email, created_at desc);
