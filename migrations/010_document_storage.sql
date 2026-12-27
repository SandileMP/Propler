alter table documents alter column content drop not null;

alter table documents add column storage_provider text not null default 'database';
alter table documents add column storage_key text;
alter table documents add column upload_status text not null default 'ready';

alter table documents add constraint documents_storage_present check (
  upload_status <> 'ready'
  or (storage_provider = 'database' and content is not null)
  or (storage_provider = 's3' and storage_key is not null)
);
