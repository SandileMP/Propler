alter table waitlist_entries alter column full_name drop not null;
alter table waitlist_entries alter column need drop not null;
alter table waitlist_entries add column if not exists marketing_opt_in boolean not null default false;
