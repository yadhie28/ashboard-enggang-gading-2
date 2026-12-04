# Inventaris Sumber Data — Dashboard Ruang Enggang Gading 2

**Tanggal Audit:** 4 Desember 2026  
**Sumber Nyata:** Google Sheets `LAPORAN EG 2A / 2026` & `LAPORAN EG 2B / 2026` (9 kolom: No/Bed, Tanggal Masuk, Nama & No. MR, Jaminan, Dokter/DPJP, Diagnosa, Catatan Pagi, Sore/Siang, Malam).  
**Keterangan Status:** **(A)** Langsung dari kolom/baris spreadsheet • **(B)** Dihitung dari data nyata • **(C)** Fakta tetap yang benar • **(D)** Tidak ada dasar → dihapus atau diganti jujur.

| Komponen / Elemen Dashboard | Status | Sumber / Rumus / Tindakan |
|---|---|---|
| Kapasitas 56 TT (EG 2A: 16 [12+4 ekstra], EG 2B: 40 [36+4 ekstra]) | **(C)** | Fakta tetap yang benar (penyebut BOR = 56 TT) |
| Standar Kemenkes (BOR 60–85%, AVLOS 6–9h, TOI 1–3h, BTO 40–50x/th, GDR ≤45‰, NDR ≤25‰) | **(C)** | Acuan baku Kemenkes RI |
| Nama/Inisial Pasien, No. MR, Bed, Wing, Tgl Masuk, Jaminan, DPJP, Diagnosa, Catatan Shift | **(A)** | Kolom A–I pada tab harian EG 2A & EG 2B (identitas disamarkan saat Mode Klinis terkunci) |
| Hari Perawatan (15.235 HP), Jumlah Hari (304 hari: 1 Jan–2 Nov 2026) | **(B)** | Jumlah pasien terisi harian (`sum(occA + occB)`) |
| Pasien Keluar (1.474), Meninggal (126), Meninggal ≥48j (100) | **(B)** | Deteksi warna cell pada spreadsheet (lihat catatan audit ketepatan) |
| BOR (89,49%), AVLOS (10,34h), TOI (1,21h), BTO (26,32x; proyeksi 1 thn ~31,6x), GDR (85,48‰), NDR (67,84‰) | **(B)** | Dihitung otomatis dengan rumus baku Kemenkes + 1 label konsisten |
| Angka tetap lama di HTML (`16.280`, `87,8%`, `5,7`, `0,79`, `44,4`, `47,1‰`, `33,8‰`, `2.485`, `288 Hari`, `Feb 83%/Mar 75,8%`) | **(D)** | **Dihapus** → diganti `—` / `Memuat...` sebelum data selesai dimuat |
| Narasi tetap (`terbukti`, `membuktikan`, `akurasi presisi`, `sterilisasi`, `Rekomendasi Manajerial` tetap) | **(D)** | **Dihapus** → diganti ringkasan netral otomatis dari angka nyata |
| Detail Pasien: Tanda vital default (18, 98%, 120, 78, 36,6, Alert), NEWS2, NKDA, Morse, Braden, FULL CODE, protokol EWS | **(D)** | **Dihapus** (kolom tidak ada di spreadsheet) + catatan jujur `"tidak tersedia di spreadsheet"` |
| Panel Surveilans EWS/NEWS2 & filter EWS Kritis/Waspada | **(D)** | **Dihapus** (tidak ada data tanda vital di spreadsheet) |
| Ekspor FHIR v4 (`SatuSehat Valid`, `Resources: 12`, observasi vital/Morse/Braden default) | **(D)** | **Dibersihkan** → hanya Patient, Encounter, Condition, Coverage nyata; label jujur `"Format FHIR R4, belum divalidasi SatuSehat"`, jumlah resource dinamis |
| Klaim `LIVE SENSUS`, `Hari Ini`, `Auto-Sync Shift 14:00`, `Scheduler Aktif`, `Auto Catch-Up` | **(D)** | **Dihapus** → diganti status jujur `"Data terakhir: [tanggal] (Arsip)"`, peringatan kuning arsip, & `"Penarikan Manual"` |
| `Px Awal: 52`, `Px Sekarang: 54`, `Operan Jaga: Minggu, 18 Oktober 2026` | **(D)** | **Dihapus** → dihitung otomatis dari data nyata (tampil `—` sebelum dimuat) |
| Template WA `"Test Boss"`, nomor WA Karu terbuka, token Fonnte di kode publik | **(D)** | **Dihapus / diamankan** (nomor disamarkan `+62 812-xxxx-0082`, token dihapus dari kode publik) |
| Menu `Analisis Jasa Pelayanan` (agregat bulanan & rincian per pegawai) | **(B/D)** | Agregat dipertahankan dengan catatan *perlu verifikasi dokumen keuangan RS*; **rincian penghasilan per pegawai dikunci di balik PIN Mode Klinis**; narasi hardcoded Jul–Agu diganti otomatis dari data |

