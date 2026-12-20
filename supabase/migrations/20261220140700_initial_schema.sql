create table if not exists public.folders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  created_at timestamptz not null default now(),
  unique (user_id, name)
);

create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  folder_id uuid references public.folders (id) on delete set null,
  name text not null check (length(trim(name)) > 0),
  mime_type text not null,
  size_bytes bigint not null check (size_bytes >= 0),
  storage_path text not null unique,
  starred boolean not null default false,
  pages integer check (pages is null or pages > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (split_part(storage_path, '/', 1) = user_id::text)
);

create index if not exists documents_user_created_idx
  on public.documents (user_id, created_at desc);

create index if not exists documents_user_folder_idx
  on public.documents (user_id, folder_id);

alter table public.folders enable row level security;
alter table public.documents enable row level security;

revoke all on table public.folders, public.documents from anon, authenticated;
grant select, insert, update, delete on table public.folders, public.documents to authenticated;

drop policy if exists "Users manage their own folders" on public.folders;
create policy "Users manage their own folders"
  on public.folders
  for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users read their own documents" on public.documents;
create policy "Users read their own documents"
  on public.documents
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users add documents to their own folders" on public.documents;
create policy "Users add documents to their own folders"
  on public.documents
  for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and (
      folder_id is null
      or exists (
        select 1
        from public.folders
        where folders.id = documents.folder_id
          and folders.user_id = (select auth.uid())
      )
    )
  );

drop policy if exists "Users update their own documents" on public.documents;
create policy "Users update their own documents"
  on public.documents
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and (
      folder_id is null
      or exists (
        select 1
        from public.folders
        where folders.id = documents.folder_id
          and folders.user_id = (select auth.uid())
      )
    )
  );

drop policy if exists "Users delete their own documents" on public.documents;
create policy "Users delete their own documents"
  on public.documents
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

insert into storage.buckets (id, name, public)
values ('securedocs', 'securedocs', false)
on conflict (id) do update set public = false;

drop policy if exists "Users upload files to their own SecureDocs folder" on storage.objects;
create policy "Users upload files to their own SecureDocs folder"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'securedocs'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Users read files from their own SecureDocs folder" on storage.objects;
create policy "Users read files from their own SecureDocs folder"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'securedocs'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Users update files in their own SecureDocs folder" on storage.objects;
create policy "Users update files in their own SecureDocs folder"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'securedocs'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'securedocs'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Users delete files from their own SecureDocs folder" on storage.objects;
create policy "Users delete files from their own SecureDocs folder"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'securedocs'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
