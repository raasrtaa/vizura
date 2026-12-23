# Vizura: Dashboard Bisnis Toko Kecantikan

Dashboard admin untuk memantau pesanan, arus kas, produk, stok, dan pelanggan.

![Dashboard](docs/dashboard.png)

## Fitur

- **Dashboard:** ringkasan pesanan, nilai penjualan, arus kas, pesanan terbaru, dan stok menipis.
- **Manajemen pesanan:** pencarian, filter wilayah dan status, urut tanggal, dan detail pesanan.
- **Buku kas:** pemasukan, pengeluaran, grafik per bulan atau tahun, export CSV, dan cetak bukti transaksi.
- **Analitik penjualan:** tren penjualan, status pesanan, produk teratas, dan export CSV.
- **Segmentasi pelanggan:** pengelompokan sederhana berdasarkan recency dan total belanja.
- **Inventaris:** peringatan stok menipis dan formulir purchase order.
- **Produk:** tambah, ubah, hapus, cari, dan filter.
- **Kupon:** tambah, ubah, dan hapus kupon yang tersimpan di database.
- **Asisten chat:** menjawab pertanyaan tentang data dengan pencocokan kata kunci (bukan model AI).

## Teknologi

Next.js (App Router), React, TypeScript, Tailwind CSS, Supabase, Recharts, Lucide Icons.

## Menjalankan secara lokal

```bash
git clone https://github.com/raasrtaa/vizura.git
npm install
```

Buat file `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=isi_url_project
NEXT_PUBLIC_SUPABASE_ANON_KEY=isi_anon_key
```

Siapkan tabel `products`, `orders`, `transactions`, dan `coupons` di Supabase, lalu:

```bash
npm run dev
```

Buka http://localhost:3000.

## Keterbatasan

- Data yang dipakai adalah data contoh.
- Belum ada login maupun pembatasan hak akses.
- Penolakan pesanan, purchase order, role, dan pengaturan toko belum tersimpan permanen.

## Rencana pengembangan

- Autentikasi dan Row Level Security berbasis role.
- Transaksi otomatis dibuat saat pesanan selesai.
- Item pesanan per produk, agar analitik produk dihitung dari pesanan.

## Pembuat

Rahma Sarita Nasution, [GitHub](https://github.com/raasrtaa), [LinkedIn](www.linkedin.com/in/raasrtaa)