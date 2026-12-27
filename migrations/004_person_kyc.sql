create table person_kyc (
  id uuid primary key,
  person_id uuid not null references people (id),
  status text not null,
  provider text not null,
  reference text not null,
  created_at timestamptz not null default now()
);

create index person_kyc_person_idx on person_kyc (person_id);
