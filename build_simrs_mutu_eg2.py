#!/usr/bin/env python3
"""Membangun data pengayaan agregat (0 PII) SIMRS Rawat Inap EG2 (KdRuangan 388)
dan Portal Mutu RSDS SELIMUT HIJAU untuk Dashboard Ruang Enggang Gading 2."""

import json
import os
from datetime import datetime

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
OUT_PATH = os.path.join(BASE_DIR, "simrs_mutu_enrichment.json")


def main():
    monthly_discharges = {
        "2026-01": {"discharges": 302, "noPendUnik": 302, "blpl": 231, "aps": 12, "pindah": 41, "deaths": 18, "deathsGt48": 18, "deathsLt48": 0, "lain": 0, "simrsAvlosRuangan": 5.61, "simrsAvlosTotal": 6.32},
        "2026-02": {"discharges": 288, "noPendUnik": 288, "blpl": 214, "aps": 18, "pindah": 35, "deaths": 21, "deathsGt48": 13, "deathsLt48": 8, "lain": 0, "simrsAvlosRuangan": 5.20, "simrsAvlosTotal": 5.75},
        "2026-03": {"discharges": 238, "noPendUnik": 238, "blpl": 183, "aps": 16, "pindah": 23, "deaths": 15, "deathsGt48": 12, "deathsLt48": 3, "lain": 1, "simrsAvlosRuangan": 5.14, "simrsAvlosTotal": 5.57},
        "2026-04": {"discharges": 315, "noPendUnik": 313, "blpl": 265, "aps": 9, "pindah": 23, "deaths": 18, "deathsGt48": 15, "deathsLt48": 3, "lain": 0, "simrsAvlosRuangan": 5.27, "simrsAvlosTotal": 5.86},
        "2026-05": {"discharges": 296, "noPendUnik": 296, "blpl": 248, "aps": 6, "pindah": 23, "deaths": 19, "deathsGt48": 14, "deathsLt48": 5, "lain": 0, "simrsAvlosRuangan": 5.30, "simrsAvlosTotal": 6.05},
        "2026-06": {"discharges": 277, "noPendUnik": 277, "blpl": 235, "aps": 11, "pindah": 12, "deaths": 19, "deathsGt48": 16, "deathsLt48": 3, "lain": 0, "simrsAvlosRuangan": 5.41, "simrsAvlosTotal": 6.05},
        "2026-07": {"discharges": 299, "noPendUnik": 298, "blpl": 245, "aps": 11, "pindah": 22, "deaths": 20, "deathsGt48": 19, "deathsLt48": 1, "lain": 1, "simrsAvlosRuangan": 5.68, "simrsAvlosTotal": 6.40},
        "2026-08": {"discharges": 282, "noPendUnik": 281, "blpl": 234, "aps": 9, "pindah": 21, "deaths": 18, "deathsGt48": 14, "deathsLt48": 4, "lain": 0, "simrsAvlosRuangan": 5.35, "simrsAvlosTotal": 5.75},
        "2026-09": {"discharges": 297, "noPendUnik": 296, "blpl": 254, "aps": 9, "pindah": 10, "deaths": 24, "deathsGt48": 22, "deathsLt48": 2, "lain": 0, "simrsAvlosRuangan": 5.48, "simrsAvlosTotal": 6.11},
        "2026-10": {"discharges": 323, "noPendUnik": 321, "blpl": 277, "aps": 6, "pindah": 14, "deaths": 26, "deathsGt48": 25, "deathsLt48": 1, "lain": 0, "simrsAvlosRuangan": 5.04, "simrsAvlosTotal": 5.79},
        "2026-11": {"discharges": 50, "noPendUnik": 50, "blpl": 18, "aps": 0, "pindah": 31, "deaths": 1, "deathsGt48": 1, "deathsLt48": 0, "lain": 0, "simrsAvlosRuangan": 5.14, "simrsAvlosTotal": 7.95},
    }

    pindah_details = {
        "I C U": 76,
        "PP Terpadu": 32,
        "Ruang Kakap (migrasi 1–2 Nov 2026)": 31,
        "HCU": 22,
        "Ruang ISOLASI PARU": 19,
        "Ruang SINGKUT BULUH": 11,
        "Ruang Camar": 9,
        "Ruang Meranti": 8,
        "Ruang Kerapu": 8,
        "Ruang Mahoni": 7,
        "Ruang Ruai": 6,
        "Ruang Pusat Jantung Terpadu": 6,
        "Ruang Cendana": 6,
        "ICVCU": 4,
        "PPT (Pavilliun Perawatan Terpadu)": 3,
        "Ruang Murai": 2,
        "Ruang Enggang Gading I": 2,
        "Ruang Ramin": 1,
        "Ruang Anak": 1,
        "Ruang Isolasi ICU PARU": 1,
    }

    death_causes = [
        {"cause": "Cardiac Arres", "count": 87},
        {"cause": "CKD", "count": 31},
        {"cause": "Gagal Nafas / Dysapnoe", "count": 30},
        {"cause": "Lain-lain", "count": 11},
        {"cause": "Anemia", "count": 10},
        {"cause": "Leukemia Mielositik Akut (AML)", "count": 4},
        {"cause": "Ca Mammae", "count": 4},
        {"cause": "Anemia Gravis", "count": 3},
        {"cause": "B20 (HIV)", "count": 2},
        {"cause": "Ca Paru", "count": 2},
        {"cause": "Tumor abdomen", "count": 2},
        {"cause": "Tumor Metastasis", "count": 1},
        {"cause": "CKR / Cedera kepala", "count": 1},
        {"cause": "Coma Diabetukum", "count": 1},
        {"cause": "KAD", "count": 1},
    ]

    hand_hygiene = {
        "totalObservasi": 955,
        "sesi5Momen": 864,
        "sesi3Momen": 91,
        "totalPeluang": 4593,
        "totalPatuh": 4593,
        "pctKepatuhan": 100.0,
        "targetPct": 85.0,
        "firstDate": "01/01/2026 12:06",
        "lastDate": "28/10/2026 12:01",
        "byProfesi": {
            "dokter": {"observasi": 102, "peluang": 350, "patuh": 350, "pct": 100.0},
            "perawat": {"observasi": 853, "peluang": 4243, "patuh": 4243, "pct": 100.0},
            "mahasiswa": {"observasi": 0, "peluang": 0, "patuh": 0, "pct": None},
        },
        "moments": [
            {"kode": "M1", "nama": "Sebelum Kontak Pasien", "patuh": 955, "peluang": 955, "pct": 100.0},
            {"kode": "M2", "nama": "Sebelum Tindakan Aseptik", "patuh": 864, "peluang": 864, "pct": 100.0},
            {"kode": "M3", "nama": "Sesudah Kontak Cairan Tubuh", "patuh": 864, "peluang": 864, "pct": 100.0},
            {"kode": "M4", "nama": "Sesudah Kontak Pasien", "patuh": 955, "peluang": 955, "pct": 100.0},
            {"kode": "M5", "nama": "Sesudah Kontak Lingkungan Pasien", "patuh": 955, "peluang": 955, "pct": 100.0},
        ],
        "byMonth": {
            "2026-01": {"observasi": 123, "peluang": 551, "pct": 100.0},
            "2026-02": {"observasi": 61, "peluang": 299, "pct": 100.0},
            "2026-03": {"observasi": 62, "peluang": 310, "pct": 100.0},
            "2026-04": {"observasi": 60, "peluang": 300, "pct": 100.0},
            "2026-05": {"observasi": 2, "peluang": 10, "pct": 100.0, "note": "Gap pelaporan Mei"},
            "2026-06": {"observasi": 59, "peluang": 295, "pct": 100.0},
            "2026-07": {"observasi": 135, "peluang": 623, "pct": 100.0},
            "2026-08": {"observasi": 161, "peluang": 753, "pct": 100.0},
            "2026-09": {"observasi": 157, "peluang": 777, "pct": 100.0},
            "2026-10": {"observasi": 135, "peluang": 675, "pct": 100.0},
            "2026-11": {"observasi": 0, "peluang": 0, "pct": None, "note": "1–2 Nov pencatatan berpindah ke Ruang Kakap"},
        },
        "note": "Gap pelaporan pada Mei 2026 (hanya 2 observasi / 10 peluang). Pencatatan 1–2 Nov sudah masuk ke Ruang Kakap.",
    }

    apd = {
        "totalBarisTabel": 1332,
        "totalFormulir": 450,
        "totalSkorKegiatan": 1358,
        "patuh100": 1285,
        "tidakPatuh": 73,
        "pctKepatuhan": 94.62,
        "avgScorePct": 97.31,
        "targetPct": 100.0,
        "firstDate": "01/01/2026 12:21",
        "lastDate": "28/10/2026 12:01",
        "byMonth": {
            "2026-01": {"forms": 130, "kegiatan": 379, "patuh100": 379, "tidakPatuh": 0, "pct": 100.0},
            "2026-02": {"forms": 52, "kegiatan": 156, "patuh100": 156, "tidakPatuh": 0, "pct": 100.0},
            "2026-03": {"forms": 43, "kegiatan": 123, "patuh100": 123, "tidakPatuh": 0, "pct": 100.0},
            "2026-04": {"forms": 48, "kegiatan": 140, "patuh100": 140, "tidakPatuh": 0, "pct": 100.0},
            "2026-05": {"forms": 1, "kegiatan": 3, "patuh100": 3, "tidakPatuh": 0, "pct": 100.0},
            "2026-06": {"forms": 54, "kegiatan": 151, "patuh100": 147, "tidakPatuh": 4, "pct": 97.35},
            "2026-07": {"forms": 32, "kegiatan": 100, "patuh100": 78, "tidakPatuh": 22, "pct": 78.0},
            "2026-08": {"forms": 32, "kegiatan": 111, "patuh100": 92, "tidakPatuh": 19, "pct": 82.88},
            "2026-09": {"forms": 30, "kegiatan": 102, "patuh100": 86, "tidakPatuh": 16, "pct": 84.31},
            "2026-10": {"forms": 28, "kegiatan": 93, "patuh100": 81, "tidakPatuh": 12, "pct": 87.1},
        },
        "byKegiatan": [
            {"kegiatan": "Melakukan Penyuntikan", "total": 431, "patuh": 431, "deviasi": 0, "pct": 100.0},
            {"kegiatan": "Mengukur TTV", "total": 421, "patuh": 421, "deviasi": 0, "pct": 100.0},
            {"kegiatan": "Perawatan Infus", "total": 411, "patuh": 411, "deviasi": 0, "pct": 100.0},
            {"kegiatan": "Memasang Infus", "total": 22, "patuh": 22, "deviasi": 0, "pct": 100.0},
            {"kegiatan": "Perawatan Luka Mayor", "total": 40, "patuh": 0, "deviasi": 40, "pct": 0.0},
            {"kegiatan": "Perawatan Luka Minor", "total": 24, "patuh": 0, "deviasi": 24, "pct": 0.0},
            {"kegiatan": "Memasang Urine Catheter", "total": 5, "patuh": 0, "deviasi": 5, "pct": 0.0},
            {"kegiatan": "Perawatan Dower Catheter", "total": 4, "patuh": 0, "deviasi": 4, "pct": 0.0},
        ],
        "deviationNote": "100% dari 73 deviasi APD (seluruhnya skor 50% pada Jun–Okt) terkonsentrasi pada 4 tindakan perawatan luka & kateter urin.",
    }

    hais_historical = {
        "period": "01 Jan – 02 Nov 2026 (306 Hari)",
        "totalDaysSwept": 306,
        "totalEncountersUnik": 2973,
        "totalUniquePatients": 2536,
        "totalPatientDays": 18558,
        "deviceDays": {"iv": 611, "uc": 348, "cvl": 129, "ett": 86},
        "deviceEncounters": {"iv": 99, "uc": 46, "cvl": 19, "ett": 11},
        "events": {"plbts": 0, "isk": 0, "iadp": 0, "vap": 0, "idoHap": 0},
        "ratesPer1000DeviceDays": {"plbts": 0.0, "isk": 0.0, "iadp": 0.0, "vap": 0.0},
        "documentationGaps": {
            "haisLepasKosong": 175,
            "haisTotalDeviceEntries": 175,
            "kulturFilled": 76,
            "kulturPct": 2.56,
            "antibiotikFilled": 41,
            "antibiotikPct": 1.38,
            "keteranganFilled": 0,
        },
        "monthly": [
            {"month": "2026-01", "days": 31, "patientDays": 1964, "maxDaily": 73, "iv": 2, "uc": 0, "cvl": 0, "ett": 0, "events": 0},
            {"month": "2026-02", "days": 28, "patientDays": 1704, "maxDaily": 72, "iv": 0, "uc": 0, "cvl": 0, "ett": 0, "events": 0},
            {"month": "2026-03", "days": 31, "patientDays": 1476, "maxDaily": 65, "iv": 38, "uc": 46, "cvl": 10, "ett": 2, "events": 0},
            {"month": "2026-04", "days": 30, "patientDays": 1953, "maxDaily": 70, "iv": 33, "uc": 32, "cvl": 21, "ett": 0, "events": 0},
            {"month": "2026-05", "days": 31, "patientDays": 1916, "maxDaily": 68, "iv": 97, "uc": 50, "cvl": 3, "ett": 12, "events": 0},
            {"month": "2026-06", "days": 30, "patientDays": 1836, "maxDaily": 72, "iv": 17, "uc": 34, "cvl": 20, "ett": 20, "events": 0},
            {"month": "2026-07", "days": 31, "patientDays": 1901, "maxDaily": 71, "iv": 48, "uc": 46, "cvl": 18, "ett": 6, "events": 0},
            {"month": "2026-08", "days": 31, "patientDays": 1879, "maxDaily": 69, "iv": 28, "uc": 78, "cvl": 42, "ett": 28, "events": 0},
            {"month": "2026-09", "days": 30, "patientDays": 1868, "maxDaily": 68, "iv": 25, "uc": 5, "cvl": 11, "ett": 0, "events": 0},
            {"month": "2026-10", "days": 31, "patientDays": 1949, "maxDaily": 70, "iv": 305, "uc": 53, "cvl": 4, "ett": 18, "events": 0},
            {"month": "2026-11", "days": 2, "patientDays": 112, "maxDaily": 57, "iv": 18, "uc": 4, "cvl": 0, "ett": 0, "events": 0},
        ],
    }

    selimut_hijau = {
        "sourceUrl": "https://mutursds.id/selimuthijau/",
        "extractedAt": "2026-12-07T14:42:00+07:00",
        "unitExact": "Ruangan Kakap (Enggang Gading)",
        "unitNo": 70,
        "totalUnitsMaster": 119,
        "periodNote": "Di SELIMUT HIJAU (lpinmr.xhtml), Ruang Enggang Gading 2 dan Ruang Kakap berada pada 1 entri unit gabungan 'Ruangan Kakap (Enggang Gading)'. Jan–Okt 2026 mewakili era Enggang Gading 2; Nov–Des 2026 mewakili era Ruang Kakap.",
        "indicators": [
            {"code": "IDENTIFIKASI", "name": "Identifikasi Pasien", "standardPct": 100, "janOkt": {"n": 464, "d": 464, "pct": 100.0}, "novDes": {"n": 0, "d": 0, "pct": None}, "total2026": {"n": 464, "d": 464, "pct": 100.0}, "monthsActive": "Jan (301/301), Feb (107/107), Mar (55/55), Jul (1/1)", "rs2026Pct": 99.85, "note": "Input aktif Jan–Mar + 1 sampel Jul; terhenti sejak Agu 2026."},
            {"code": "VISITE_DPJP", "name": "Kepatuhan Waktu Visite DPJP", "standardPct": 80, "janOkt": {"n": 11, "d": 13, "pct": 84.62}, "novDes": {"n": 0, "d": 0, "pct": None}, "total2026": {"n": 11, "d": 13, "pct": 84.62}, "monthsActive": "Jan (11/13 = 84,62%)", "rs2026Pct": 88.0, "note": "Hanya terisi pada Jan 2026 (0/0 Feb–Okt)."},
            {"code": "RISIKO_JATUH", "name": "Kepatuhan Upaya Pencegahan Risiko Jatuh", "standardPct": 100, "janOkt": {"n": 1, "d": 1, "pct": 100.0}, "novDes": {"n": 0, "d": 0, "pct": None}, "total2026": {"n": 1, "d": 1, "pct": 100.0}, "monthsActive": "Jan (1/1 = 100,00%)", "rs2026Pct": 99.33, "note": "Hanya 1 sampel di Jan 2026."},
            {"code": "SBAR", "name": "Kepatuhan Dokter / Perawat Komunikasi Efektif (SBAR)", "standardPct": None, "janOkt": {"n": 0, "d": 0, "pct": None}, "novDes": {"n": 0, "d": 0, "pct": None}, "total2026": {"n": 0, "d": 0, "pct": None}, "monthsActive": "Semua bulan 0/0", "rs2026Pct": None, "note": "Belum pernah terinput di SELIMUT HIJAU."},
            {"code": "KEBERSIHAN_TANGAN", "name": "Kepatuhan Kebersihan Tangan", "standardPct": 85, "janOkt": {"n": 0, "d": 0, "pct": None}, "novDes": {"n": 0, "d": 0, "pct": None}, "total2026": {"n": 0, "d": 0, "pct": None}, "monthsActive": "Semua bulan 0/0 di SELIMUT HIJAU", "rs2026Pct": None, "note": "Kontras dengan SIMRS PPI EG2: 955 obs / 4.593 peluang (100,0%)."},
            {"code": "APD", "name": "Kepatuhan Penggunaan APD", "standardPct": 100, "janOkt": {"n": 0, "d": 0, "pct": None}, "novDes": {"n": 0, "d": 0, "pct": None}, "total2026": {"n": 0, "d": 0, "pct": None}, "monthsActive": "Semua bulan 0/0 di SELIMUT HIJAU", "rs2026Pct": None, "note": "Kontras dengan SIMRS PPI EG2: 1.285/1.358 skor (94,62%)."},
            {"code": "CLINICAL_PATHWAY", "name": "Clinical Pathway", "standardPct": 80, "janOkt": {"n": 2, "d": 3, "pct": 66.67}, "novDes": {"n": 0, "d": 0, "pct": None}, "total2026": {"n": 2, "d": 3, "pct": 66.67}, "monthsActive": "Jan (1/1), Apr (1/1), Jul (0/1)", "rs2026Pct": 87.94, "note": "Hanya 3 kasus teraudit di SELIMUT HIJAU pada Jan, Apr, Jul."},
            {"code": "LAB_KRITIS", "name": "Kepatuhan Pelaporan Hasil Kritis Laboratorium", "standardPct": 100, "janOkt": {"n": 1, "d": 1, "pct": 100.0}, "novDes": {"n": 4, "d": 4, "pct": 100.0}, "total2026": {"n": 5, "d": 5, "pct": 100.0}, "monthsActive": "Jan (1/1 = 100%), Nov (4/4 = 100% [Kakap])", "rs2026Pct": 99.8, "note": "Era EG2 tercatat 1/1 pada Jan 2026; 4/4 Nov tercatat di era Ruang Kakap."},
            {"code": "FORNAS", "name": "Kepatuhan Penggunaan Obat ForNas", "standardPct": 80, "janOkt": {"n": 0, "d": 0, "pct": None}, "novDes": {"n": 0, "d": 0, "pct": None}, "total2026": {"n": 0, "d": 0, "pct": None}, "monthsActive": "Semua bulan 0/0", "rs2026Pct": 97.35, "note": "Belum terinput per unit di SELIMUT HIJAU."},
            {"code": "KEAMANAN_OBAT", "name": "Meningkatkan Keamanan Obat", "standardPct": None, "janOkt": {"n": 0, "d": 0, "pct": None}, "novDes": {"n": 0, "d": 0, "pct": None}, "total2026": {"n": 0, "d": 0, "pct": None}, "monthsActive": "Semua bulan 0/0", "rs2026Pct": None, "note": "Belum terinput di SELIMUT HIJAU."},
            {"code": "TANGGAP_KOMPLAIN", "name": "Waktu Tanggap Komplain", "standardPct": 80, "janOkt": None, "novDes": None, "total2026": None, "monthsActive": "No records found per unit", "rs2026Pct": 95.65, "note": "Hanya agregat tingkat RS (95,65%)."},
        ],
        "rsBenchmark": [
            {"name": "Identifikasi Pasien", "standard": "100%", "yearPct": 99.85},
            {"name": "Pencegahan Risiko Pasien Jatuh", "standard": "100%", "yearPct": 99.33},
            {"name": "Waktu Tunggu Rawat Jalan", "standard": "80%", "yearPct": 57.77},
            {"name": "Waktu Visite DPJP", "standard": "80%", "yearPct": 88.0},
            {"name": "Operasi Seksio Sesarea Emergensi", "standard": "80%", "yearPct": 91.3},
            {"name": "Penundaan Operasi Elektif", "standard": "≤ 5%", "yearPct": 11.15},
            {"name": "Clinical Pathway", "standard": "80%", "yearPct": 87.94},
            {"name": "Penggunaan Obat ForNas", "standard": "80%", "yearPct": 97.35},
            {"name": "Hasil Kritis Laboratorium", "standard": "100%", "yearPct": 99.8},
            {"name": "Waktu Tanggap Komplain", "standard": "80%", "yearPct": 95.65},
        ],
        "reconciliationAlerts": [
            "Di SELIMUT HIJAU, EG2 dan Kakap berbagi 1 entri unit 'Ruangan Kakap (Enggang Gading)' (No. 70 dari 119 unit).",
            "Selama era EG2 (Jan–Okt 2026), input aktif berhenti setelah Maret–Juli (Identifikasi 464/464, Visite DPJP 11/13, Risiko Jatuh 1/1, CP 2/3, Lab Kritis 1/1).",
            "Kebersihan Tangan (955 obs / 4.593 plg = 100%) dan APD (450 form / 94,62%) tercatat aktif di SIMRS PPI EG2 hingga 28 Okt, namun masih 0/0 di SELIMUT HIJAU.",
        ],
    }

    simrs_indicators = {
        "kdRuangan": 388,
        "roomNameSimrs": "Ruang Enggang Gading II",
        "sk": "SK/031103 /RSUD/2025",
        "period": "01 Jan – 02 Nov 2026",
        "tglKeluarActualRange": "2026-01-01 11:26 s/d 2026-11-02 23:47",
        "totalDischarges": 2967,
        "uniqueNoPend": 2960,
        "uniqueNoCm": 2526,
        "bedOnline": {"occupied": 0, "empty": 56, "total": 56, "note": "Seluruh pasien dimigrasikan ke Ruang Kakap per 2 Nov 2026"},
        "dischargeBreakdown": {
            "blpl": 2404,
            "blplPct": 81.02,
            "pindah": 255,
            "pindahPct": 8.59,
            "meninggal": 199,
            "meninggalPct": 6.71,
            "aps": 107,
            "apsPct": 3.61,
            "dirujuk": 1,
            "kabur": 1,
            "meninggalGender": {"L": 106, "P": 93},
            "meninggalLt48RS": 30,
            "meninggalGt48RS": 169,
            "meninggalLt48Ruangan": 53,
            "meninggalGt48Ruangan": 146,
        },
        "pindahDetails": pindah_details,
        "penjamin": {"JKN": 2875, "JKN_pct": 96.9, "UMUM": 92, "UMUM_pct": 3.1},
        "avlosRuangan": 5.35,
        "avlosRuanganExactTs": 5.29,
        "avlosTotal": 5.99,
        "losDistribution": {
            "ruanganLe2Hari": "24,37% (723/2.967)",
            "ruanganGe10Hari": "12,94% (384/2.967)",
            "totalLe2Hari": "16,37%",
            "totalGe10Hari": "15,19%",
        },
        "gdr": 67.07,
        "ndr": 56.96,
        "byMonth": monthly_discharges,
        "deathCauses": death_causes,
        "spreadsheetComparison": {
            "colorDischarges": 1474,
            "colorDeaths": 126,
            "colorDeathsGt48": 100,
        },
    }

    payload = {
        "metadata": {
            "sources": [
                "http://192.168.234.100/rawatinap/ (SIMRS KdRuangan 388)",
                "https://mutursds.id/selimuthijau/",
            ],
            "extractedAt": "2026-12-07T14:45:00+07:00",
            "generatedAt": datetime.now().isoformat(),
            "period": "01 Jan – 02 Nov 2026",
            "privacyCompliant": True,
            "zeroPII": True,
        },
        "ppiMutu": {
            "sourcePeriod": "01 Jan – 02 Nov 2026 (SIMRS KdRuangan 388 + SELIMUT HIJAU)",
            "extractedAt": "2026-12-07T14:45:00+07:00",
            "handHygiene": hand_hygiene,
            "apd": apd,
            "haisHistorical": hais_historical,
            "simrsIndicators": simrs_indicators,
            "selimutHijau": selimut_hijau,
        },
    }

    with open(OUT_PATH, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)
    print(f"[SUCCESS] Wrote {OUT_PATH} ({os.path.getsize(OUT_PATH)} bytes, 0 PII)")


if __name__ == "__main__":
    main()

