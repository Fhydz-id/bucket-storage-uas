# Bucket Storage (Simulasi Cloud Storage)

UAS Cloud Computing - Sistem Informasi S-1, Universitas Pamulang.

Aplikasi web untuk mengelola bucket, folder, dan file dokumen akademik.
Frontend: HTML, CSS, JavaScript. Backend cloud: Supabase Storage. Hosting: Vercel.

## Fitur
- 5 bucket wajib: bucket-akademik, bucket-dosen, bucket-materi, bucket-administrasi, bucket-arsip
- Buat dan hapus bucket
- Buat dan hapus folder (bisa bersarang)
- Unggah file (tombol atau drag and drop), format PDF, DOCX, XLSX, JPG
- Pencarian file dan folder berdasarkan nama
- Unduh, buka, dan hapus file; setiap file punya URL publik

## Struktur
```
index.html          halaman utama
css/style.css       tampilan
js/config.js        URL dan publishable key Supabase (isi sendiri)
js/app.js           logika aplikasi (memanggil Supabase Storage)
supabase/setup.sql  pembuatan bucket dan policy
```

## Menjalankan
1. Jalankan `supabase/setup.sql` di Supabase SQL Editor.
2. Isi `js/config.js` dengan Project URL dan publishable key.
3. Buka `index.html` lewat server lokal, misalnya `python -m http.server 8000`.
