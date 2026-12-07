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
| **Rekonsiliasi SIMRS Rawat Inap (`KdRuangan 388`, 1 Jan–2 Nov 2026)** | **(A/B — Audit 7 Des 2026)** | Ekstraksi *read-only* `2.967` pasien keluar (`2.404` BLPL, `255` pindah [termasuk `31` ke Ruang Kakap 1–2 Nov], `199` meninggal [`<48j RS: 30`, `≥48j RS: 169`], `107` APS, `1` dirujuk, `1` kabur; JKN `2.875`, UMUM `92`), koreksi dari `1.474` deteksi warna cell: **BOR `89,49%`**, **AVLOS sensus `5,13h`** (`avlosRuangan SIMRS 5,35h`, `Total RS 5,99h`), **TOI `0,60h`**, **BTO `52,98x`** (proyeksi ~`63,6x`/thn), **GDR `67,07‰`**, **NDR `56,96‰`**. |
| **PPI SIMRS EG2 (`KdRuangan 388`, 1 Jan–2 Nov 2026)** | **(A/B — Audit 7 Des 2026)** | Kebersihan Tangan 5 Momen WHO **`100,0%`** (`955` obs / `4.593` peluang; gap Mei `2` obs), Penggunaan APD **`94,62%`** (`1.285/1.358` skor dari `450` form; `73` deviasi 50% pada perawatan luka & kateter urin), dan Surveilans HAIs 306 hari (`2.973` enc / `18.558` patient-days; IV `611`, UC `348`, CVL `129`, ETT `86` hari-alat; **`0` HAIs**; celah `0/175` tgl lepas). Nol PII. |
| **Portal Mutu RSDS — SELIMUT HIJAU (`https://mutursds.id/selimuthijau/`)** | **(A/B — Audit 7 Des 2026)** | Ekstraksi *read-only* 11 indikator INM unit gabungan No. 70/119 **`Ruangan Kakap (Enggang Gading)`** era EG2 (`Jan–Okt 2026`) + 10 pembanding RS 2026: Identifikasi `464/464 (100,0%)`, Visite DPJP `11/13 (84,62%, Jan)`, Risiko Jatuh `1/1 (100,0%, Jan)`, CP `2/3 (66,67%)`, Hasil Kritis Lab `1/1 (100,0%, Jan)`; HH/APD/SBAR `0/0` di SELIMUT HIJAU. |
| Angka tetap lama di HTML (`16.280`, `87,8%`, `5,7`, `0,79`, `44,4`, `47,1‰`, `33,8‰`, `2.485`, `288 Hari`, `Feb 83%/Mar 75,8%`) | **(D)** | **Dihapus** → diganti `—` / `Memuat...` sebelum data selesai dimuat |
| Narasi tetap (`terbukti`, `membuktikan`, `akurasi presisi`, `sterilisasi`, `Rekomendasi Manajerial` tetap) | **(D)** | **Dihapus** → diganti ringkasan netral otomatis dari angka nyata |
| Detail Pasien: Tanda vital default (18, 98%, 120, 78, 36,6, Alert), NEWS2, NKDA, Morse, Braden, FULL CODE, protokol EWS | **(D)** | **Dihapus** (kolom tidak ada di spreadsheet) + catatan jujur `"tidak tersedia di spreadsheet"` |
| Panel Surveilans EWS/NEWS2 & filter EWS Kritis/Waspada | **(D)** | **Dihapus** (tidak ada data tanda vital di spreadsheet) |
| Ekspor FHIR v4 (`SatuSehat Valid`, `Resources: 12`, observasi vital/Morse/Braden default) | **(D)** | **Dibersihkan** → hanya Patient, Encounter, Condition, Coverage nyata; label jujur `"Format FHIR R4, belum divalidasi SatuSehat"`, jumlah resource dinamis |
| Klaim `LIVE SENSUS`, `Hari Ini`, `Auto-Sync Shift 14:00`, `Scheduler Aktif`, `Auto Catch-Up` | **(D)** | **Dihapus** → diganti status jujur `"Data terakhir: [tanggal] (Arsip)"`, peringatan kuning arsip, & `"Penarikan Manual"` |
| `Px Awal: 52`, `Px Sekarang: 54`, `Operan Jaga: Minggu, 18 Oktober 2026` | **(D)** | **Dihapus** → dihitung otomatis dari data nyata (tampil `—` sebelum dimuat) |
| Template WA `"Test Boss"`, nomor WA Karu terbuka, token Fonnte di kode publik | **(D)** | **Dihapus / diamankan** (nomor disamarkan `+62 812-xxxx-0082`, token dihapus dari kode publik) |
| Menu `Analisis Jasa Pelayanan` (agregat bulanan & rincian per pegawai) | **(B/D)** | Agregat dipertahankan dengan catatan *perlu verifikasi dokumen keuangan RS*; **rincian penghasilan per pegawai dikunci di balik PIN Mode Klinis**; narasi hardcoded Jul–Agu diganti otomatis dari data |

