alter table person_kyc add column if not exists liveness_status text not null default 'not_started';
alter table person_kyc add column if not exists reviewed_by text not null default '';
alter table person_kyc add column if not exists reviewed_at timestamptz;
alter table person_kyc add column if not exists review_note text not null default '';
alter table person_kyc add column if not exists updated_at timestamptz not null default now();

alter table documents add column if not exists scan_status text not null default 'pending';
alter table documents add column if not exists scan_detail text not null default '';
update documents set scan_status = 'clean', scan_detail = 'Recorded before the scan hook.' where scan_status = 'pending' and upload_status = 'ready';

alter table compliance_tasks add column if not exists sla_due_at timestamptz;
alter table compliance_tasks add column if not exists assigned_at timestamptz;

alter table audit_events add column if not exists entity_type text not null default '';
alter table audit_events add column if not exists entity_id text not null default '';
alter table audit_events add column if not exists before_json jsonb not null default '{}'::jsonb;
alter table audit_events add column if not exists after_json jsonb not null default '{}'::jsonb;

create table if not exists reminder_sends (
  id uuid primary key,
  company_id uuid not null references companies (id),
  kind text not null,
  due_on date not null,
  offset_days integer not null,
  sent_at timestamptz not null default now(),
  unique (company_id, kind, due_on, offset_days)
);

create table if not exists consent_events (
  id uuid primary key,
  customer_id uuid references customers (id),
  subject_key text not null default '',
  purpose text not null,
  granted boolean not null,
  version text not null,
  source text not null,
  created_at timestamptz not null default now()
);

alter table privacy_requests add column if not exists detail text not null default '';
alter table privacy_requests add column if not exists due_at timestamptz;
alter table privacy_requests add column if not exists completed_at timestamptz;
alter table privacy_requests add column if not exists operator_sub text not null default '';
alter table privacy_requests add column if not exists export_json jsonb;

alter table domains add column if not exists dns_notes text not null default '';
alter table domains add column if not exists updated_at timestamptz not null default now();
alter table mailboxes add column if not exists updated_at timestamptz not null default now();

alter table waitlist_entries add column if not exists phone text not null default '';
alter table waitlist_entries add column if not exists interests text not null default '';
alter table waitlist_entries add column if not exists source text not null default '';

create table if not exists contact_messages (
  id uuid primary key,
  full_name text not null,
  email text not null,
  phone text not null default '',
  message text not null,
  created_at timestamptz not null default now()
);

create or replace function audit_events_immutable() returns trigger as $$
begin
  raise exception 'audit_events is append-only';
end;
$$ language plpgsql;

drop trigger if exists audit_events_no_update on audit_events;
create trigger audit_events_no_update
before update or delete on audit_events
for each row execute function audit_events_immutable();
