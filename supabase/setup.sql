-- ============================================================
-- Setup Bucket Storage - UAS Cloud Computing
-- Jalankan SEKALI di Supabase: SQL Editor > New query > Run
-- Aman dijalankan ulang.
-- ============================================================

-- 1) Lima bucket wajib (public = bisa diakses publik via URL)
insert into storage.buckets (id, name, public) values
  ('bucket-akademik',      'bucket-akademik',      true),
  ('bucket-dosen',         'bucket-dosen',         true),
  ('bucket-materi',        'bucket-materi',        true),
  ('bucket-administrasi',  'bucket-administrasi',  true),
  ('bucket-arsip',         'bucket-arsip',         true)
on conflict (id) do nothing;

-- 2) Izin untuk aplikasi (role anon = pengunjung yang memakai publishable key)
--    Supaya fitur Buat/Hapus bucket dari aplikasi berfungsi:
drop policy if exists "bs_buckets_select" on storage.buckets;
drop policy if exists "bs_buckets_insert" on storage.buckets;
drop policy if exists "bs_buckets_delete" on storage.buckets;
create policy "bs_buckets_select" on storage.buckets for select to anon using (true);
create policy "bs_buckets_insert" on storage.buckets for insert to anon with check (true);
create policy "bs_buckets_delete" on storage.buckets for delete to anon using (true);

--    Supaya list / upload / replace / hapus file berfungsi:
drop policy if exists "bs_objects_select" on storage.objects;
drop policy if exists "bs_objects_insert" on storage.objects;
drop policy if exists "bs_objects_update" on storage.objects;
drop policy if exists "bs_objects_delete" on storage.objects;
create policy "bs_objects_select" on storage.objects for select to anon using (true);
create policy "bs_objects_insert" on storage.objects for insert to anon with check (true);
create policy "bs_objects_update" on storage.objects for update to anon using (true) with check (true);
create policy "bs_objects_delete" on storage.objects for delete to anon using (true);

-- CATATAN: kebijakan ini sengaja terbuka karena soal meminta aplikasi
-- "akses publik" tanpa login. Untuk produksi, tambahkan Supabase Auth
-- dan batasi policy ke role "authenticated".
