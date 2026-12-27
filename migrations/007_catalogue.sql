create table if not exists catalogue_products (
  code text primary key,
  name text not null,
  kind text not null,
  billing text not null,
  price_cents integer not null,
  available boolean not null default true,
  entitlements jsonb not null default '[]'::jsonb,
  queue_kinds jsonb not null default '[]'::jsonb,
  flow text not null default 'request',
  marketing_path text not null default '',
  summary text not null default ''
);

alter table orders add column if not exists product_code text;
alter table subscriptions add column if not exists product_code text;
alter table compliance_tasks add column if not exists product_code text;

update orders set product_code = 'registration' where product_code is null and kind = 'registration';
update subscriptions set product_code = case when tier = 'plus' then 'compliance-plus' else 'compliance-base' end where product_code is null;
update compliance_tasks set product_code = case
  when kind in ('name_reservation', 'incorporation', 'initial_beneficial_ownership', 'sars_income_tax_number') then 'registration'
  when kind = 'csd' then 'compliance-plus'
  when kind in ('annual_return', 'beneficial_ownership', 'bee') then 'compliance-base'
  when kind = 'domain' then 'domain'
  when kind = 'email' then 'email'
  else product_code
end
where product_code is null;
