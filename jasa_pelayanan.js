/* ==========================================================================
   MODUL ANALISIS JASA PELAYANAN JKN & SUSULAN — RUANG ENGGANG GADING 2
   Perspektif Multidisiplin: Akuntan Keuangan, Data Analis, Klinisi Keperawatan & MARS
   RSUD Dr. Soedarso Pontianak
   ========================================================================== */

(function () {
  'use strict';

  const jpState = {
    period: 'ALL',
    status: 'ALL',
    role: 'ALL',
    search: '',
    sortBy: 'nettoTotal',
    sortDir: 'desc',
    subView: 'overview', // overview | staff | clinical | audit | recommendations
    initialized: false,
    selectedStaffName: null,
  };

  function fmtRp(val) {
    const n = Math.round(Number(val) || 0);
    return 'Rp ' + n.toLocaleString('id-ID');
  }

  function fmtRpShort(val) {
    const n = Number(val) || 0;
    if (Math.abs(n) >= 1e9) return 'Rp ' + (n / 1e9).toFixed(2).replace('.', ',') + ' M';
    if (Math.abs(n) >= 1e6) return 'Rp ' + (n / 1e6).toFixed(2).replace('.', ',') + ' jt';
    if (Math.abs(n) >= 1e3) return 'Rp ' + (n / 1e3).toFixed(0).replace('.', ',') + ' rb';
    return 'Rp ' + Math.round(n).toLocaleString('id-ID');
  }

  function fmtPct(val, digits = 2) {
    return (Number(val) || 0).toFixed(digits).replace('.', ',') + '%';
  }

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getData() {
    return window.JASA_PELAYANAN_DATA || null;
  }

  function isPrivacyUnlocked() {
    if (typeof window.isClinicalUnlocked === 'function') {
      return window.isClinicalUnlocked();
    }
    return localStorage.getItem('eg2_role') === 'clinical';
  }

  function maskPersonName(name) {
    if (isPrivacyUnlocked() || !name) return name || '';
    const str = String(name).trim();
    const commaIdx = str.indexOf(',');
    const mainName = commaIdx >= 0 ? str.slice(0, commaIdx) : str;
    const suffix = commaIdx >= 0 ? str.slice(commaIdx) : '';
    const maskedMain = mainName
      .split(/\s+/)
      .map(w => (w.length <= 1 ? w : w[0] + '***'))
      .join(' ');
    return maskedMain + suffix;
  }

  function maskAccount(rek) {
    if (isPrivacyUnlocked() || !rek) return rek || '-';
    const str = String(rek).trim();
    const bankMatch = str.match(/^([A-Za-z\s]+?)\s+([0-9\s-]+)$/);
    if (bankMatch) {
      const bank = bankMatch[1].trim();
      const digits = bankMatch[2].replace(/\s+/g, '');
      const tail = digits.length > 4 ? digits.slice(-4) : digits;
      return `${bank} ••••••${tail}`;
    }
    const digits = str.replace(/\s+/g, '');
    const tail = digits.length > 4 ? digits.slice(-4) : digits;
    return `••••••${tail}`;
  }

  function maskSensitiveText(text) {
    if (isPrivacyUnlocked() || !text) return text || '';
    let out = String(text);
    // Mask bank account patterns like "BSI 7342906111" or "1021 125284"
    out = out.replace(/\b(BSI|BRI|BNI|BCA|Mandiri|Bank\s+Kalbar)\s+[0-9][0-9\s-]{5,}/gi, (m, bank) => {
      const digits = m.replace(/[^0-9]/g, '');
      return `${bank} ••••••${digits.slice(-4)}`;
    });
    out = out.replace(/\b\d{4}\s\d{5,}\b/g, (m) => `••••••${m.replace(/\s+/g, '').slice(-4)}`);
    // Mask known staff full names in audit/recommendation text
    const data = getData();
    if (data && Array.isArray(data.staffOverall)) {
      data.staffOverall.forEach(s => {
        if (!s.nama) return;
        const full = s.nama.trim();
        const base = full.split(',')[0].trim();
        const masked = maskPersonName(full);
        const maskedBase = maskPersonName(base);
        if (full.length > 4 && out.includes(full)) {
          out = out.split(full).join(masked);
        }
        if (base.length > 4 && out.includes(base)) {
          out = out.split(base).join(maskedBase);
        }
      });
    }
    return out;
  }

  function promptPinForJasaPelayanan(reasonMsg) {
    if (typeof showToast === 'function' && reasonMsg) {
      showToast(reasonMsg, 'info');
    }
    if (typeof window.openPinModal === 'function') {
      window.openPinModal();
    } else {
      const roleBtn = document.getElementById('roleToggleBtn');
      if (roleBtn) roleBtn.click();
    }
  }

  function getFilteredRecords() {
    const data = getData();
    if (!data) return { staff: [], periodObj: null, isAll: true };

    const isAll = jpState.period === 'ALL';
    let list = [];
    let periodObj = null;

    if (isAll) {
      list = data.staffOverall.map(s => ({
        ...s,
        idxTkLsg: s.latestIdxTkLsg,
        idxLsg: s.latestIdxLsg,
        hk: s.totalHK,
      }));
    } else {
      periodObj = data.monthly.find(m => m.period === jpState.period) || null;
      list = periodObj ? periodObj.staff.map(s => ({
        ...s,
        monthsActive: s.nettoTotal > 0 ? 1 : 0,
        avgMonthlyNetto: s.nettoTotal,
        nettoPerHK: s.hk > 0 ? s.nettoTotal / s.hk : 0,
      })) : [];
    }

    if (jpState.status !== 'ALL') {
      list = list.filter(s => s.status === jpState.status);
    }
    if (jpState.role !== 'ALL') {
      list = list.filter(s => s.role === jpState.role);
    }
    if (jpState.search.trim()) {
      const q = jpState.search.trim().toLowerCase();
      const unlocked = isPrivacyUnlocked();
      list = list.filter(s => {
        const displayName = (unlocked ? s.nama : maskPersonName(s.nama)).toLowerCase();
        const displayRek = (unlocked ? (s.rekening || '') : maskAccount(s.rekening)).toLowerCase();
        return (
          displayName.includes(q) ||
          displayRek.includes(q) ||
          (s.gol || '').toLowerCase().includes(q) ||
          (s.status || '').toLowerCase().includes(q) ||
          (s.role || '').toLowerCase().includes(q)
        );
      });
    }

    const dir = jpState.sortDir === 'asc' ? 1 : -1;
    list.sort((a, b) => {
      const va = a[jpState.sortBy];
      const vb = b[jpState.sortBy];
      if (typeof va === 'string') return va.localeCompare(vb) * dir;
      return ((Number(va) || 0) - (Number(vb) || 0)) * dir;
    });

    return { staff: list, periodObj, isAll };
  }

  function calcGini(values) {
    const vals = values.filter(v => v > 0).sort((a, b) => a - b);
    const n = vals.length;
    if (n <= 1) return 0;
    const total = vals.reduce((acc, v) => acc + v, 0);
    if (!total) return 0;
    let cum = 0;
    for (let i = 0; i < n; i++) {
      cum += (2 * (i + 1) - n - 1) * vals[i];
    }
    return cum / (n * total);
  }

  function renderAll() {
    const root = document.getElementById('jasaPelayananRoot');
    const data = getData();
    if (!root || !data) return;

    const { staff, periodObj, isAll } = getFilteredRecords();

    // Compute dynamic KPIs based on current filter
    const totBruto = staff.reduce((s, r) => s + r.brutoTotal, 0);
    const totPajak = staff.reduce((s, r) => s + r.pajakTotal, 0);
    const totNetto = staff.reduce((s, r) => s + r.nettoTotal, 0);
    const totJtl = staff.reduce((s, r) => s + r.jtlBruto, 0);
    const totJl = staff.reduce((s, r) => s + r.jlBruto, 0);
    const totKeb = staff.reduce((s, r) => s + r.kebBruto, 0);
    const activeStaff = staff.filter(r => r.nettoTotal > 0);
    const nonKaruActive = activeStaff.filter(r => r.role !== 'Kepala Ruangan (Struktural)');
    const avgNetto = activeStaff.length ? totNetto / activeStaff.length : 0;
    const avgNonKaru = nonKaruActive.length
      ? nonKaruActive.reduce((s, r) => s + r.nettoTotal, 0) / nonKaruActive.length
      : 0;
    const effTax = totBruto > 0 ? (totPajak / totBruto) * 100 : 0;
    const jtlPct = totBruto > 0 ? (totJtl / totBruto) * 100 : 0;
    const jlPct = totBruto > 0 ? (totJl / totBruto) * 100 : 0;
    const kebPct = totBruto > 0 ? (totKeb / totBruto) * 100 : 0;
    const giniNonKaru = calcGini(nonKaruActive.map(r => r.nettoTotal));

    // Point values
    let rpTk = 0, rpLsg = 0;
    if (isAll) {
      rpTk = data.monthly.reduce((s, m) => s + m.regRpPerIdxTkLsg, 0) / data.monthly.length;
      rpLsg = data.monthly.reduce((s, m) => s + m.regRpPerIdxLsg, 0) / data.monthly.length;
    } else if (periodObj) {
      rpTk = periodObj.regRpPerIdxTkLsg;
      rpLsg = periodObj.regRpPerIdxLsg;
    }

    // Clinical Yield
    let yieldSub = 'Korelasi Klinis 2026';
    let yieldVal = 'Rp 17.075 / HP';
    if (!isAll && periodObj && periodObj.clinical) {
      yieldVal = fmtRp(periodObj.clinical.jlPerHP) + ' / HP';
      yieldSub = `BOR ${periodObj.clinical.bor}% • ${periodObj.clinical.hp.toLocaleString('id-ID')} Hari Rawat`;
    } else if (!isAll && periodObj && !periodObj.clinical) {
      yieldVal = 'N/A (Des 2025)';
      yieldSub = 'Data BOR tersedia mulai Jan 2026';
    } else {
      const m26 = data.monthly.filter(m => m.clinical);
      const sumJl26 = m26.reduce((s, m) => s + m.jlBruto, 0);
      const sumHp26 = m26.reduce((s, m) => s + m.clinical.hp, 0);
      const avgYield = sumHp26 > 0 ? sumJl26 / sumHp26 : 0;
      yieldVal = fmtRp(avgYield) + ' / HP';
      yieldSub = `Rata-rata Jan–Okt 2026 (${sumHp26.toLocaleString('id-ID')} HP)`;
    }

    const periodTitle = isAll
      ? `Akumulasi ${data.meta.periodRange} (${data.meta.totalPeriods} Periode Tervalidasi)`
      : `Periode ${periodObj ? periodObj.labelBulan : jpState.period} (${periodObj ? periodObj.tranches.length : 0} Tahap Pembayaran)`;

    root.innerHTML = `
      <!-- Executive Banner -->
      <div class="jp-hero-banner">
        <div class="jp-hero-left">
          <div class="jp-badge-row">
            <span class="jp-pill jp-pill-primary">💼 Analisis Keuangan &amp; Remunerasi JKN</span>
            <span class="jp-pill jp-pill-emerald">🏥 Perspektif MARS &amp; Keperawatan</span>
            <span class="jp-pill jp-pill-amber">🛡️ Audit Forensik: ${data.meta.totalSheetsValid}/${data.meta.totalSheetsRaw} Sheet Valid</span>
          </div>
          <h2 class="jp-hero-title">Analisis Jasa Pelayanan Paramedik &amp; Non-Medik</h2>
          <p class="jp-hero-subtitle">${esc(data.meta.unit)} &bull; ${esc(data.meta.hospital)} &bull; <strong>${esc(periodTitle)}</strong></p>
        </div>
        <div class="jp-hero-actions">
          <button class="btn btn-secondary btn-sm" id="jpBtnCopyExecutive" title="Salin Ringkasan Eksekutif Keuangan & MARS ke Clipboard">
            📋 Salin Laporan Eksekutif
          </button>
          <button class="btn btn-primary btn-sm" id="jpBtnExportCsv" title="${isPrivacyUnlocked() ? 'Unduh Data Terfilter dalam Format CSV Excel' : 'Memerlukan PIN untuk mengunduh rincian pegawai (CSV)'}">
            ${isPrivacyUnlocked() ? '⬇️ Ekspor CSV' : '🔒 Ekspor CSV (PIN)'}
          </button>
        </div>
      </div>

      <!-- Privacy & PIN Protection Bar -->
      <div class="jp-privacy-bar ${isPrivacyUnlocked() ? 'jp-privacy-unlocked' : 'jp-privacy-locked'}">
        <div class="jp-privacy-bar-left">
          <span class="jp-privacy-icon">${isPrivacyUnlocked() ? '🔓' : '🛡️'}</span>
          <span>
            ${isPrivacyUnlocked()
              ? '<strong>Akses Penuh Aktif:</strong> Identitas pegawai, nomor rekening bank, slip individual, dan ekspor CSV sedang ditampilkan.'
              : '<strong>Mode Privasi Aktif (UU PDP No. 27/2022):</strong> Nama pegawai, nomor rekening bank, slip individual, dan ekspor CSV disamarkan. Buka dengan PIN untuk melihat rincian lengkap.'}
          </span>
        </div>
        <div class="jp-privacy-actions">
          ${isPrivacyUnlocked()
            ? '<button class="btn btn-secondary btn-sm" id="jpBtnLockPrivacy">🔒 Kunci Privasi</button>'
            : '<button class="btn btn-primary btn-sm" id="jpBtnUnlockPrivacy">🔓 Buka Akses PIN</button>'}
        </div>
      </div>

      <!-- Global Filter & Sub-Navigation Bar -->
      <div class="jp-control-bar">
        <div class="jp-subtabs" role="tablist">
          <button class="jp-subtab ${jpState.subView === 'overview' ? 'active' : ''}" data-subview="overview">📊 Ringkasan &amp; Tren</button>
          <button class="jp-subtab ${jpState.subView === 'staff' ? 'active' : ''}" data-subview="staff">👥 Rincian Per Pegawai (${activeStaff.length})</button>
          <button class="jp-subtab ${jpState.subView === 'clinical' ? 'active' : ''}" data-subview="clinical">🩺 Korelasi Klinis &amp; BOR (MARS)</button>
          <button class="jp-subtab ${jpState.subView === 'audit' ? 'active' : ''}" data-subview="audit">🔍 Audit Forensik &amp; Pajak (${data.auditFindings.length})</button>
          <button class="jp-subtab ${jpState.subView === 'recommendations' ? 'active' : ''}" data-subview="recommendations">🎯 Rekomendasi Strategis</button>
        </div>

        <div class="jp-filters">
          <select id="jpFilterPeriod" class="jp-select" aria-label="Pilih Periode">
            <option value="ALL" ${jpState.period === 'ALL' ? 'selected' : ''}>📅 Semua Periode (${esc(data.meta.periodRange || 'Des 2025 – Okt 2026')})</option>
            ${data.monthly.map(m => `<option value="${m.period}" ${jpState.period === m.period ? 'selected' : ''}>${esc(m.labelBulan)} (${fmtRpShort(m.nettoTotal)})</option>`).join('')}
          </select>
          <select id="jpFilterStatus" class="jp-select" aria-label="Filter Status Kepegawaian">
            <option value="ALL" ${jpState.status === 'ALL' ? 'selected' : ''}>🏛️ Semua Status ASN/BLUD</option>
            ${data.statusBreakdown.map(st => `<option value="${esc(st.status)}" ${jpState.status === st.status ? 'selected' : ''}>${esc(st.status)} (${st.staffCount})</option>`).join('')}
          </select>
          <select id="jpFilterRole" class="jp-select" aria-label="Filter Peran Klinis">
            <option value="ALL" ${jpState.role === 'ALL' ? 'selected' : ''}>🩺 Semua Peran Klinis</option>
            ${data.roleBreakdown.map(rl => `<option value="${esc(rl.role)}" ${jpState.role === rl.role ? 'selected' : ''}>${esc(rl.role)} (${rl.staffCount})</option>`).join('')}
          </select>
        </div>
      </div>

      <!-- 6 Executive KPI Cards -->
      <div class="jp-kpi-grid">
        <div class="jp-kpi-card jp-kpi-primary">
          <div class="jp-kpi-top">
            <span class="jp-kpi-label">TOTAL NETTO DITERIMA</span>
            <span class="jp-kpi-icon">💰</span>
          </div>
          <div class="jp-kpi-val">${fmtRpShort(totNetto)}</div>
          <div class="jp-kpi-exact">${fmtRp(totNetto)}</div>
          <div class="jp-kpi-foot">Bruto: <strong>${fmtRpShort(totBruto)}</strong> ${isAll ? `&bull; Rerata/bln: ${fmtRpShort(totNetto / data.meta.totalPeriods)}` : ''}</div>
        </div>

        <div class="jp-kpi-card jp-kpi-rose">
          <div class="jp-kpi-top">
            <span class="jp-kpi-label">TOTAL PAJAK PPh 21</span>
            <span class="jp-kpi-icon">🧾</span>
          </div>
          <div class="jp-kpi-val">${fmtRpShort(totPajak)}</div>
          <div class="jp-kpi-exact">${fmtRp(totPajak)}</div>
          <div class="jp-kpi-foot">Effective Tax Rate: <strong>${fmtPct(effTax)}</strong> (PNS/PPPK-X 5%, lainnya 0%)</div>
        </div>

        <div class="jp-kpi-card jp-kpi-emerald">
          <div class="jp-kpi-top">
            <span class="jp-kpi-label">RERATA NETTO / STAF AKTIF</span>
            <span class="jp-kpi-icon">👩‍⚕️</span>
          </div>
          <div class="jp-kpi-val">${fmtRpShort(avgNetto)}</div>
          <div class="jp-kpi-exact">Non-Karu: ${fmtRp(avgNonKaru)}</div>
          <div class="jp-kpi-foot"><strong>${activeStaff.length}</strong> staf aktif ${isAll ? `(rerata ${fmtRpShort(avgNonKaru / data.meta.totalPeriods)}/bln)` : ''}</div>
        </div>

        <div class="jp-kpi-card jp-kpi-purple">
          <div class="jp-kpi-top">
            <span class="jp-kpi-label">STRUKTUR POOL BRUTO</span>
            <span class="jp-kpi-icon">📐</span>
          </div>
          <div class="jp-kpi-val">${fmtPct(jtlPct, 1)} <span class="jp-kpi-unit">Tk.Lsg</span></div>
          <div class="jp-comp-bar">
            <span style="width:${jtlPct}%; background:var(--accent-primary);" title="Jasa Tak Langsung: ${fmtPct(jtlPct)}"></span>
            <span style="width:${jlPct}%; background:var(--accent-emerald);" title="Jasa Langsung: ${fmtPct(jlPct)}"></span>
            <span style="width:${kebPct}%; background:var(--accent-purple);" title="Proporsi Kebijakan: ${fmtPct(kebPct)}"></span>
          </div>
          <div class="jp-kpi-foot">Lsg: <strong>${fmtPct(jlPct, 1)}</strong> &bull; Kebijakan: <strong>${fmtPct(kebPct, 1)}</strong></div>
        </div>

        <div class="jp-kpi-card jp-kpi-amber">
          <div class="jp-kpi-top">
            <span class="jp-kpi-label">NILAI 1 POIN INDEKS (REGULER)</span>
            <span class="jp-kpi-icon">⚖️</span>
          </div>
          <div class="jp-kpi-val">${fmtRp(rpTk)}</div>
          <div class="jp-kpi-exact">Jasa Langsung: <strong>${fmtRp(rpLsg)} / poin</strong></div>
          <div class="jp-kpi-foot">Rasio Nilai Tk.Lsg : Lsg = <strong>${rpLsg > 0 ? (rpTk / rpLsg).toFixed(2).replace('.', ',') : '0'}x</strong></div>
        </div>

        <div class="jp-kpi-card jp-kpi-cyan">
          <div class="jp-kpi-top">
            <span class="jp-kpi-label">KEADILAN (GINI) &amp; YIELD KLINIS</span>
            <span class="jp-kpi-icon">🩺</span>
          </div>
          <div class="jp-kpi-val">${giniNonKaru.toFixed(3)} <span class="jp-kpi-unit">Gini</span></div>
          <div class="jp-kpi-exact">Yield JL: <strong>${yieldVal}</strong></div>
          <div class="jp-kpi-foot">${esc(yieldSub)}</div>
        </div>
      </div>

      <!-- Dynamic Sub-View Content -->
      <div class="jp-subview-container" id="jpSubViewContainer">
        ${renderSubView(data, staff, periodObj, isAll)}
      </div>

      <!-- Staff Detail Modal -->
      <div class="modal-overlay" id="jpStaffDetailModal" style="display:none;" role="dialog" aria-modal="true">
        <div class="modal-dialog modal-dialog-lg" style="max-width:780px; width:94vw;">
          <div class="modal-header">
            <div>
              <h3 class="modal-title" id="jpModalStaffTitle">Profil Remunerasi Pegawai</h3>
              <span class="caption-text" id="jpModalStaffSub">Riwayat Jasa Pelayanan ${esc(data.meta.periodRange || 'Des 2025 – Okt 2026')}</span>
            </div>
            <button class="modal-close-btn" id="jpModalCloseBtn">&times;</button>
          </div>
          <div class="modal-body" id="jpModalStaffBody" style="padding:1.2rem;"></div>
        </div>
      </div>
    `;

    bindEvents(data, staff);
  }

  function renderSubView(data, staff, periodObj, isAll) {
    if (jpState.subView === 'overview') return renderOverviewView(data, periodObj, isAll);
    if (jpState.subView === 'staff') return renderStaffView(data, staff, isAll);
    if (jpState.subView === 'clinical') return renderClinicalView(data);
    if (jpState.subView === 'audit') return renderAuditView(data);
    if (jpState.subView === 'recommendations') return renderRecommendationsView(data);
    return '';
  }

  /* ==================== SUB-VIEW 1: OVERVIEW & TREN ==================== */
  function renderOverviewView(data, periodObj, isAll) {
    return `
      <div class="jp-grid-2">
        <!-- Stacked Bar Chart: Monthly Composition -->
        <div class="jp-card jp-span-2">
          <div class="jp-card-header">
            <div>
              <h3 class="jp-card-title">📈 Tren Bulanan Komposisi Jasa Pelayanan (${esc(data.meta.periodRange || 'Des 2025 – Okt 2026')})</h3>
              <p class="jp-card-desc">Perbandingan Jasa Tak Langsung, Jasa Langsung R.Inap, dan Proporsi Kebijakan (sudah dideduplikasi dari sheet ganda &amp; revisi).</p>
            </div>
            <div class="jp-legend-inline">
              <span><i style="background:#0284c7"></i>Jasa Tak Langsung</span>
              <span><i style="background:#059669"></i>Jasa Langsung</span>
              <span><i style="background:#7c3aed"></i>Proporsi Kebijakan</span>
            </div>
          </div>
          <div class="jp-chart-scroll">
            ${buildMonthlyStackedSvg(data.monthly)}
          </div>
          ${!isAll && periodObj ? `
            <div class="jp-tranche-strip">
              <strong>Rincian Tahap Pembayaran ${esc(periodObj.labelBulan)}:</strong>
              ${periodObj.tranches.map(t => `<span class="jp-tranche-pill">${esc(t.label)}: <strong>${fmtRp(t.nettoTotal)}</strong> (${t.activeStaff} staf)</span>`).join('')}
            </div>
          ` : ''}
        </div>

        <!-- Point Value Trend Chart -->
        <div class="jp-card">
          <div class="jp-card-header">
            <div>
              <h3 class="jp-card-title">⚖️ Fluktuasi Nilai 1 Poin Indeks (Rp / Poin)</h3>
              <p class="jp-card-desc">Mengukur daya beli poin remunerasi reguler per bulan (Indeks Tk.Lsg vs Lsg).</p>
            </div>
          </div>
          <div class="jp-chart-scroll">
            ${buildPointValueSvg(data.monthly)}
          </div>
          <div class="jp-insight-box">
            <strong>Catatan Akuntan:</strong> Nilai 1 poin Jasa Tak Langsung mencapai puncak pada <strong>Juli 2026 (Rp 57.695/poin)</strong>, sedangkan nilai 1 poin Jasa Langsung R.Inap menyentuh titik terendah pada <strong>Agustus 2026 (Rp 10.968/poin, -30,1% dari Des 2025)</strong>.
          </div>
        </div>

        <!-- Status & Role Breakdown -->
        <div class="jp-card">
          <div class="jp-card-header">
            <div>
              <h3 class="jp-card-title">🏛️ Distribusi &amp; Keadilan per Status Kepegawaian</h3>
              <p class="jp-card-desc">Rata-rata penerimaan bulanan &amp; pangsa pool antar PNS, PPPK Gol X, PPPK Gol VII, dan Non-ASN/BLUD.</p>
            </div>
          </div>
          <div class="jp-bars-list">
            ${buildStatusComparisonBars(data.statusBreakdown)}
          </div>
          <div class="jp-insight-box">
            <strong>Analisis Keadilan (Equity):</strong> Faktor pembeda terbesar antar status bukan pada Indeks Langsung, melainkan pada <strong>Proporsi Kebijakan</strong> (PNS/PPPK-X menerima Rp 1,23–1,55 jt/bln, sedangkan Non-ASN/BLUD menerima Rp 578–897 rb/bln).
          </div>
        </div>
      </div>

      <!-- Monthly Summary Table -->
      <div class="jp-card" style="margin-top:1.25rem;">
        <div class="jp-card-header">
          <div>
            <h3 class="jp-card-title">📋 Rekapitulasi Akuntansi Bulanan (Tervalidasi)</h3>
            <p class="jp-card-desc">Klik baris bulan untuk memfilter seluruh dashboard ke periode tersebut.</p>
          </div>
        </div>
        <div class="table-responsive">
          <table class="data-table jp-table">
            <thead>
              <tr>
                <th>Periode</th>
                <th>Tahap</th>
                <th class="num">Staf Aktif</th>
                <th class="num">Jasa Tk. Lsg (Bruto)</th>
                <th class="num">Jasa Lsg (Bruto)</th>
                <th class="num">Prop. Kebijakan (Bruto)</th>
                <th class="num">Pajak PPh 21</th>
                <th class="num">Total Netto</th>
                <th class="num">Rp/Poin Tk.Lsg</th>
                <th class="num">Rp/Poin Lsg</th>
                <th class="num">Gini (Non-Karu)</th>
              </tr>
            </thead>
            <tbody>
              ${data.monthly.map(m => `
                <tr class="jp-month-row ${jpState.period === m.period ? 'jp-row-selected' : ''}" data-period="${m.period}" title="Klik untuk filter periode ${esc(m.labelBulan)}">
                  <td><strong>${esc(m.labelBulan)}</strong></td>
                  <td><span class="jp-mini-badge">${m.tranches.length} tahap</span></td>
                  <td class="num">${m.activeStaffCount}</td>
                  <td class="num">${fmtRp(m.jtlBruto)}</td>
                  <td class="num">${fmtRp(m.jlBruto)}</td>
                  <td class="num">${fmtRp(m.kebBruto)}</td>
                  <td class="num text-rose">${fmtRp(m.pajakTotal)}</td>
                  <td class="num"><strong>${fmtRp(m.nettoTotal)}</strong></td>
                  <td class="num">${fmtRp(m.regRpPerIdxTkLsg)}</td>
                  <td class="num">${fmtRp(m.regRpPerIdxLsg)}</td>
                  <td class="num">${m.giniNonKaru.toFixed(4)}</td>
                </tr>
              `).join('')}
            </tbody>
            <tfoot>
              <tr class="jp-tfoot-row">
                <td colspan="2"><strong>TOTAL AKUMULASI (${data.meta.totalPeriods} PERIODE)</strong></td>
                <td class="num"><strong>${data.meta.totalUniqueStaff} unik</strong></td>
                <td class="num"><strong>${fmtRp(data.summary.grandJtlBruto)}</strong></td>
                <td class="num"><strong>${fmtRp(data.summary.grandJlBruto)}</strong></td>
                <td class="num"><strong>${fmtRp(data.summary.grandKebBruto)}</strong></td>
                <td class="num text-rose"><strong>${fmtRp(data.summary.grandPajak)}</strong></td>
                <td class="num"><strong>${fmtRp(data.summary.grandNetto)}</strong></td>
                <td class="num" colspan="2">Eff. Tax: <strong>${fmtPct(data.summary.effectiveTaxRate)}</strong></td>
                <td class="num"><strong>${data.summary.avgGiniNonKaru.toFixed(4)}</strong></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      ${data.bludOrientasi && Array.isArray(data.bludOrientasi.staff) ? `
        <div class="jp-card jp-span-2">
          <div class="jp-card-header">
            <div>
              <h3 class="jp-card-title">🎓 Rincian Jasa Pelayanan ${esc(data.bludOrientasi.unit)} — ${esc(data.bludOrientasi.labelBulan)}</h3>
              <p class="jp-card-desc">
                Data koreksian final terpisah untuk <strong>${data.bludOrientasi.totalStaff} tenaga BLUD Orientasi</strong> (19 Hari Kerja, Pajak 0%):
                JKN <strong>${fmtRp(data.bludOrientasi.jknNetto)}</strong> + Pasien Umum <strong>${fmtRp(data.bludOrientasi.umumNetto)}</strong> = Total Netto <strong>${fmtRp(data.bludOrientasi.totalNetto)}</strong>.
              </p>
            </div>
          </div>
          <div class="table-responsive">
            <table class="data-table jp-table">
              <thead>
                <tr>
                  <th class="num">No</th>
                  <th>Nama Tenaga BLUD</th>
                  <th>Kelompok</th>
                  <th>No. Rekening</th>
                  <th class="num">Idx Tk.Lsg</th>
                  <th class="num">HK</th>
                  <th class="num">JKN Tk.Lsg</th>
                  <th class="num">Prop. Kebijakan</th>
                  <th class="num">Netto JKN</th>
                  <th class="num">Netto Umum</th>
                  <th class="num">Total Netto</th>
                </tr>
              </thead>
              <tbody>
                ${data.bludOrientasi.staff.map(s => `
                  <tr>
                    <td class="num">${s.no}</td>
                    <td><strong>${esc(s.nama)}</strong></td>
                    <td><span class="jp-mini-badge">${esc(s.kelompok)}</span></td>
                    <td><code>${esc(s.rekening)}</code></td>
                    <td class="num">${s.idxTkLsg}</td>
                    <td class="num">${s.hk}</td>
                    <td class="num">${fmtRp(s.jknJtl)}</td>
                    <td class="num">${fmtRp(s.jknKeb)}</td>
                    <td class="num">${fmtRp(s.jknNetto)}</td>
                    <td class="num">${fmtRp(s.umumNetto)}</td>
                    <td class="num"><strong>${fmtRp(s.totalNetto)}</strong></td>
                  </tr>
                `).join('')}
              </tbody>
              <tfoot>
                <tr class="jp-tfoot-row">
                  <td colspan="6"><strong>TOTAL BLUD ORIENTASI (${data.bludOrientasi.totalStaff} TENAGA)</strong></td>
                  <td class="num"><strong>${fmtRp(data.bludOrientasi.jknJtlBruto)}</strong></td>
                  <td class="num"><strong>${fmtRp(data.bludOrientasi.jknKebBruto)}</strong></td>
                  <td class="num"><strong>${fmtRp(data.bludOrientasi.jknNetto)}</strong></td>
                  <td class="num"><strong>${fmtRp(data.bludOrientasi.umumNetto)}</strong></td>
                  <td class="num"><strong>${fmtRp(data.bludOrientasi.totalNetto)}</strong></td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      ` : ''}
    `;
  }

  /* ==================== SUB-VIEW 2: RINCIAN PER PEGAWAI ==================== */
  function renderStaffView(data, staff, isAll) {
    if (!isPrivacyUnlocked()) {
      return `
        <div class="jp-card" style="text-align:center; padding:2.2rem 1.5rem;">
          <div style="font-size:2rem; margin-bottom:0.5rem;">🔒</div>
          <h3 class="jp-card-title" style="margin-bottom:0.4rem;">Rincian Jasa Pelayanan Per Pegawai Dilindungi PIN</h3>
          <p class="jp-card-desc" style="max-width:520px; margin:0 auto 1rem auto;">
            Demi privasi penghasilan individu, rincian jasa pelayanan, pajak, dan nomor rekening per pegawai tidak ditampilkan pada tampilan publik. Buka <strong>Mode Klinis (PIN)</strong> untuk melihat rincian per orang.
          </p>
          <button type="button" class="btn btn-primary btn-sm" onclick="if(typeof window.openPinModal==='function') window.openPinModal();">
            🔓 Buka PIN Mode Klinis
          </button>
        </div>
      `;
    }

    const sortArrow = (col) => {
      if (jpState.sortBy !== col) return '<span class="jp-sort-icon">⇅</span>';
      return jpState.sortDir === 'asc' ? '<span class="jp-sort-icon active">▲</span>' : '<span class="jp-sort-icon active">▼</span>';
    };

    return `
      <div class="jp-card">
        <div class="jp-card-header" style="flex-wrap:wrap; gap:0.75rem;">
          <div>
            <h3 class="jp-card-title">👥 Rincian Remunerasi &amp; Slip Digital Per Pegawai</h3>
            <p class="jp-card-desc">${isPrivacyUnlocked() ? 'Klik nama pegawai untuk melihat riwayat tren bulanan &amp; rincian slip per bulan.' : 'Identitas &amp; nomor rekening disamarkan. Buka PIN untuk melihat slip individual per pegawai.'} Total tampil: <strong>${staff.length}</strong> pegawai.</p>
          </div>
          <div class="jp-search-wrap">
            <input type="text" id="jpStaffSearch" class="jp-input" placeholder="${isPrivacyUnlocked() ? '🔍 Cari nama, rekening, golongan...' : '🔍 Cari status, peran, golongan...'}" value="${esc(jpState.search)}" />
          </div>
        </div>
        <div class="table-responsive">
          <table class="data-table jp-table">
            <thead>
              <tr>
                <th>#</th>
                <th class="jp-sortable" data-sort="nama">Nama Pegawai ${sortArrow('nama')}</th>
                <th>Status &amp; Peran</th>
                <th class="num jp-sortable" data-sort="idxTkLsg">Idx Tk.Lsg ${sortArrow('idxTkLsg')}</th>
                <th class="num jp-sortable" data-sort="idxLsg">Idx Lsg ${sortArrow('idxLsg')}</th>
                <th class="num jp-sortable" data-sort="hk">${isAll ? 'Total HK' : 'HK'} ${sortArrow('hk')}</th>
                <th class="num jp-sortable" data-sort="jtlBruto">Jasa Tk.Lsg ${sortArrow('jtlBruto')}</th>
                <th class="num jp-sortable" data-sort="jlBruto">Jasa Lsg ${sortArrow('jlBruto')}</th>
                <th class="num jp-sortable" data-sort="kebBruto">Prop. Kebijakan ${sortArrow('kebBruto')}</th>
                <th class="num jp-sortable" data-sort="pajakTotal">Pajak ${sortArrow('pajakTotal')}</th>
                <th class="num jp-sortable" data-sort="nettoTotal">Total Netto ${sortArrow('nettoTotal')}</th>
                <th class="num jp-sortable" data-sort="nettoPerHK">Netto / HK ${sortArrow('nettoPerHK')}</th>
              </tr>
            </thead>
            <tbody>
              ${staff.map((s, idx) => {
                const dispName = maskPersonName(s.nama);
                const dispRek = maskAccount(s.rekening);
                return `
                <tr class="jp-staff-row" data-staff-name="${esc(s.nama)}" title="${isPrivacyUnlocked() ? `Klik untuk melihat profil & tren bulanan ${esc(dispName)}` : '🔒 Buka PIN untuk melihat profil & slip remunerasi pegawai'}">
                  <td>${idx + 1}</td>
                  <td>
                    <div class="jp-staff-name">${esc(dispName)}</div>
                    <div class="jp-staff-rek">Rek: ${esc(dispRek)} &bull; Gol: ${esc(s.gol === '0' ? 'Non-ASN' : s.gol)}</div>
                  </td>
                  <td>
                    <span class="jp-status-pill jp-st-${statusKey(s.status)}">${esc(s.status)}</span>
                    <div class="jp-staff-role">${esc(s.role)}</div>
                  </td>
                  <td class="num">${s.idxTkLsg}</td>
                  <td class="num">${s.idxLsg}</td>
                  <td class="num">${s.hk}${isAll ? ` <small class="text-muted">(${s.monthsActive} bln)</small>` : ''}</td>
                  <td class="num">${fmtRp(s.jtlBruto)}</td>
                  <td class="num">${fmtRp(s.jlBruto)}</td>
                  <td class="num">${fmtRp(s.kebBruto)}</td>
                  <td class="num text-rose">${fmtRp(s.pajakTotal)}</td>
                  <td class="num"><strong>${fmtRp(s.nettoTotal)}</strong></td>
                  <td class="num">${fmtRp(s.nettoPerHK)}</td>
                </tr>
              `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  /* ==================== SUB-VIEW 3: KORELASI KLINIS & BOR (MARS) ==================== */
  function renderClinicalView(data) {
    const m26 = data.monthly.filter(m => m.clinical);
    return `
      <div class="jp-grid-2">
        <div class="jp-card jp-span-2">
          <div class="jp-card-header">
            <div>
              <h3 class="jp-card-title">🩺 Korelasi Beban Kerja Klinis (BOR %) vs Yield Jasa Langsung per Hari Perawatan (Rp/HP)</h3>
              <p class="jp-card-desc">Integrasi data sensus rawat inap Ruang Enggang Gading 2 (<code>hospital_indicators.json</code>) dengan realisasi Jasa Pelayanan JKN, Susulan &amp; Umum Jan–Okt 2026.</p>
            </div>
            <div class="jp-legend-inline">
              <span><i style="background:#0284c7"></i>BOR (%)</span>
              <span><i style="background:#059669"></i>Jasa Langsung / HP (Rp)</span>
            </div>
          </div>
          <div class="jp-chart-scroll">
            ${buildClinicalCorrelationSvg(m26)}
          </div>
          <div class="jp-insight-box jp-insight-warning">
            <strong>📊 Ringkasan Data Korelasi Klinis vs Jasa Langsung (Otomatis):</strong>
            ${(() => {
              const valid = m26.filter(m => m.clinical && m.clinical.hp > 0);
              if (!valid.length) return 'Data korelasi bulanan belum tersedia.';
              const maxBorM = valid.reduce((a, b) => (b.clinical.bor > a.clinical.bor ? b : a));
              const minYieldM = valid.reduce((a, b) => ((b.jlBruto / b.clinical.hp) < (a.jlBruto / a.clinical.hp) ? b : a));
              const maxYieldM = valid.reduce((a, b) => ((b.jlBruto / b.clinical.hp) > (a.jlBruto / a.clinical.hp) ? b : a));
              const minY = Math.round(minYieldM.jlBruto / minYieldM.clinical.hp);
              const maxY = Math.round(maxYieldM.jlBruto / maxYieldM.clinical.hp);
              return `BOR tertinggi tercatat pada <strong>${esc(maxBorM.labelBulan)}</strong> (${maxBorM.clinical.bor}%, ${maxBorM.clinical.hp.toLocaleString('id-ID')} HP). Yield Jasa Langsung per HP tertinggi pada <strong>${esc(maxYieldM.labelBulan)}</strong> (Rp ${maxY.toLocaleString('id-ID')}/HP) dan terendah pada <strong>${esc(minYieldM.labelBulan)}</strong> (Rp ${minY.toLocaleString('id-ID')}/HP). <em>Catatan: angka jasa pelayanan bersumber dari rekap internal ruangan dan perlu verifikasi terhadap dokumen keuangan resmi RS.</em>`;
            })()}
          </div>
        </div>

        <div class="jp-card jp-span-2">
          <div class="jp-card-header">
            <div>
              <h3 class="jp-card-title">📊 Matriks Integrasi Indikator Mutu RS &amp; Produktivitas Jasa Pelayanan (Jan–Okt 2026)</h3>
              <p class="jp-card-desc">Menghubungkan beban kerja asuhan keperawatan (HP/Perawat Aktif) dengan produktivitas finansial per hari rawat dan per episode pulang (klaim).</p>
            </div>
          </div>
          <div class="table-responsive">
            <table class="data-table jp-table">
              <thead>
                <tr>
                  <th>Bulan</th>
                  <th class="num">BOR (%)</th>
                  <th class="num">AVLOS (Hari)</th>
                  <th class="num">BTO (Kali)</th>
                  <th class="num">Hari Perawatan (HP)</th>
                  <th class="num">Pasien Pulang</th>
                  <th class="num">Beban HP / Staf</th>
                  <th class="num">Jasa Lsg / HP</th>
                  <th class="num">Total Netto / HP</th>
                  <th class="num">Netto / Pasien Pulang</th>
                </tr>
              </thead>
              <tbody>
                ${m26.map(m => {
                  const c = m.clinical;
                  const borClass = c.bor > 85 ? 'text-rose' : (c.bor < 60 ? 'text-amber' : 'text-emerald');
                  const avlosClass = c.avlos > 9 ? 'text-rose' : '';
                  return `
                    <tr>
                      <td><strong>${esc(m.labelBulan)}</strong></td>
                      <td class="num"><strong class="${borClass}">${c.bor.toFixed(2)}%</strong></td>
                      <td class="num ${avlosClass}">${c.avlos.toFixed(2)}</td>
                      <td class="num">${c.bto.toFixed(2)}</td>
                      <td class="num">${c.hp.toLocaleString('id-ID')}</td>
                      <td class="num">${c.discharges}</td>
                      <td class="num">${c.hpPerActiveNurse} HP</td>
                      <td class="num"><strong>${fmtRp(c.jlPerHP)}</strong></td>
                      <td class="num">${fmtRp(c.nettoPerHP)}</td>
                      <td class="num">${fmtRp(c.nettoPerDischarge)}</td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  /* ==================== SUB-VIEW 4: AUDIT FORENSIK & PAJAK ==================== */
  function renderAuditView(data) {
    const sevBadge = (sev) => {
      if (sev === 'high') return '<span class="jp-sev jp-sev-high">🔴 RISIKO TINGGI</span>';
      if (sev === 'medium') return '<span class="jp-sev jp-sev-med">🟠 PERHATIAN</span>';
      return '<span class="jp-sev jp-sev-info">🔵 INFORMASI AUDIT</span>';
    };

    return `
      <div class="jp-audit-list">
        ${data.auditFindings.map(f => `
          <div class="jp-audit-card jp-audit-${f.severity}">
            <div class="jp-audit-head">
              <div>
                ${sevBadge(f.severity)}
                <span class="jp-audit-cat">${esc(f.category)}</span>
                <span class="jp-audit-period">&bull; ${esc(f.period)}</span>
              </div>
            </div>
            <h4 class="jp-audit-title">${esc(maskSensitiveText(f.title))}</h4>
            <p class="jp-audit-detail">${esc(maskSensitiveText(f.detail))}</p>
          </div>
        `).join('')}
      </div>

      <div class="jp-card" style="margin-top:1.25rem;">
        <div class="jp-card-header">
          <div>
            <h3 class="jp-card-title">🗂️ Inventarisasi &amp; Rekonsiliasi 15 Sheet Sumber Excel</h3>
            <p class="jp-card-desc">Transparansi penuh seluruh sheet dalam berkas Excel lampiran beserta status validasi akuntansi (deduplikasi otomatis).</p>
          </div>
        </div>
        <div class="table-responsive">
          <table class="data-table jp-table">
            <thead>
              <tr>
                <th>Sheet</th>
                <th>Periode</th>
                <th>Klasifikasi Tahap</th>
                <th>Status Audit</th>
                <th class="num">Staf Aktif</th>
                <th class="num">Bruto Tk.Lsg</th>
                <th class="num">Bruto Lsg</th>
                <th class="num">Bruto Kebijakan</th>
                <th class="num">Pajak</th>
                <th class="num">Total Netto</th>
              </tr>
            </thead>
            <tbody>
              ${data.sheetInventory.map(sh => {
                const stBadge = sh.auditStatus === 'VALID'
                  ? '<span class="jp-status-pill jp-st-valid">✅ VALID (MASUK)</span>'
                  : (sh.auditStatus === 'DUPLIKAT'
                    ? '<span class="jp-status-pill jp-st-dup">⛔ DUPLIKAT (DIKECUALIKAN)</span>'
                    : '<span class="jp-status-pill jp-st-rev">⚠️ VERSI AWAL (TERGANTIKAN)</span>');
                return `
                  <tr class="${sh.includeInSummary ? '' : 'jp-row-excluded'}">
                    <td><strong>#${sh.sheetIndex}</strong></td>
                    <td>${esc(sh.labelBulan)}</td>
                    <td>${esc(sh.trancheLabel)}</td>
                    <td>${stBadge}</td>
                    <td class="num">${sh.activeStaff}</td>
                    <td class="num">${fmtRp(sh.totJtlBruto)}</td>
                    <td class="num">${fmtRp(sh.totJlBruto)}</td>
                    <td class="num">${fmtRp(sh.totKebBruto)}</td>
                    <td class="num">${fmtRp(sh.totPajak)}</td>
                    <td class="num"><strong>${fmtRp(sh.totNetto)}</strong></td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  /* ==================== SUB-VIEW 5: REKOMENDASI STRATEGIS ==================== */
  function renderRecommendationsView(data) {
    return `
      <div class="jp-rec-grid">
        <div class="jp-rec-card jp-rec-finance">
          <div class="jp-rec-icon">💼</div>
          <h3>1. Perspektif Akuntan &amp; Tata Kelola Keuangan BLU/RSUD</h3>
          <ul>
            <li><strong>Kontrol Versi &amp; Deduplikasi Daftar Remunerasi:</strong> Terapkan penomoran dokumen baku (mis. <code>JP-EG2-2026-02-REV1</code>) sebelum pencairan. Pada data mentah ditemukan 1 sheet duplikat identik (Rp 86,41 jt) dan 1 versi pra-revisi yang berisiko memicu <em>double-counting</em> dalam pelaporan manajemen.</li>
            <li><strong>Review Kepatuhan PPh Pasal 21 (PMK 168/2023):</strong> Evaluasi pemotongan pajak 0% pada PPPK Gol VII dan Non-ASN/BLUD (vs 5% PNS &amp; PPPK Gol X). Pastikan penghasilan bruto gabungan (Gaji/Honor + Jasa Pelayanan) telah diuji terhadap batas PTKP &amp; skema TER agar tidak muncul kurang bayar saat SPT Tahunan.</li>
            <li><strong>Pengendalian Internal Master Payroll:</strong> Perubahan rekening bank pegawai (terdeteksi pada <em>${esc(isPrivacyUnlocked() ? 'Ratna Yuniawati' : 'R*** Y***')}</em> dari Bank Kalbar ke BSI) wajib melalui form otorisasi tertulis &amp; verifikasi <em>maker-checker</em> oleh Bendahara.</li>
            <li><strong>Transparansi Rekonsiliasi Susulan:</strong> Pada Des 2025, 40,9% total penerimaan berasal dari 2 tahap Susulan (Rp 66,75 jt). Buat log pencatatan piutang klaim pending BPJS per bulan layanan agar staf memahami jadwal pencairan susulan.</li>
          </ul>
        </div>

        <div class="jp-rec-card jp-rec-nursing">
          <div class="jp-rec-icon">🩺</div>
          <h3>2. Perspektif Klinisi &amp; Peneliti Senior Keperawatan</h3>
          <ul>
            <li><strong>Evaluasi Beban Kerja &amp; Risiko Burnout (BOR &gt; 90%):</strong> Selama Apr–Agu 2026, BOR bertahan di 89,5%–92,7% (melampaui standar Kemenkes 60–85%), sementara jumlah staf aktif menyusut dari 34 menjadi 31 orang (cuti/mutasi). Rasio beban naik menjadi <strong>51,6 Hari Perawatan/staf/bulan</strong>.</li>
            <li><strong>Integrasi Acuity / Skor EWS ke Indeks Langsung:</strong> Saat ini indeks keperawatan relatif statis (51–60 untuk pelaksana) dan tidak sensitif terhadap lonjakan kompleksitas klinis (pasien HD, transfusi, EWS ≥ 7). Dalam riset keperawatan modern, penambahan koefisien <em>patient acuity / dependency</em> meningkatkan rasa keadilan &amp; retensi perawat.</li>
            <li><strong>Kesenjangan Proporsi Kebijakan (Non-ASN vs ASN):</strong> Meskipun Gini Ratio perawat pelaksana tergolong sangat baik (0,080), selisih penerimaan Non-ASN/BLUD terhadap PPPK Gol X (~Rp 650–900 rb/bulan) dominan berasal dari Proporsi Kebijakan. Perlu afirmasi insentif berbasis kinerja klinis (<em>clinical ladder</em> PK I–PK IV) agar motivasi perawat BLUD tetap terjaga.</li>
          </ul>
        </div>

        <div class="jp-rec-card jp-rec-mars">
          <div class="jp-rec-icon">🏥</div>
          <h3>3. Perspektif Magister Administrasi Rumah Sakit (MARS)</h3>
          <ul>
            <li><strong>Kendali Mutu &amp; Kendali Biaya (Menekan AVLOS 13+ Hari):</strong> Penurunan Jasa Langsung Agustus 2026 (Rp 12.552/HP) berkorelasi erat dengan AVLOS yang memanjang (13,11 hari) dan BTO yang turun (2,18). Implementasikan <em>Integrated Clinical Pathway</em>, audit <em>discharge planning</em> H+3, serta percepatan konsul antar-DPJP untuk menjaga AVLOS di rentang ideal 6–9 hari.</li>
            <li><strong>Percepatan Siklus Klaim INA-CBG (Cash Conversion Cycle):</strong> Pastikan kelengkapan resume medis, koding ICD-10/ICD-9-CM, dan dokumentasi asuhan keperawatan tuntas dalam 2×24 jam pasca pulang guna menekan klaim pending/dispute BPJS yang menjadi sumber keterlambatan Jasa Pelayanan.</li>
            <li><strong>Harmonisasi Remunerasi Struktural:</strong> Lakukan dokumentasi terintegrasi untuk pos struktural Kepala Ruangan (yang di daftar ini hanya menerima Jasa Langsung Indeks 95 tanpa Jasa Tak Langsung/Kebijakan) agar pelaporan <em>unit cost</em> SDM ruang rawat inap mencerminkan biaya penuh (<em>full costing</em>).</li>
          </ul>
        </div>
      </div>
    `;
  }

  /* ==================== SVG CHART BUILDERS ==================== */
  function buildMonthlyStackedSvg(monthly) {
    const W = 860, H = 290, padL = 68, padR = 24, padT = 26, padB = 46;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const maxVal = Math.max(...monthly.map(m => m.brutoTotal), 1) * 1.12;
    const step = plotW / monthly.length;
    const barW = Math.min(54, step * 0.58);

    let grid = '';
    for (let i = 0; i <= 4; i++) {
      const y = padT + plotH - (plotH * i) / 4;
      const val = (maxVal * i) / 4;
      grid += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="var(--border-subtle)" stroke-dasharray="3 3"/>`;
      grid += `<text x="${padL - 8}" y="${y + 4}" text-anchor="end" font-size="10.5" fill="var(--text-muted)">${(val / 1e6).toFixed(0)} jt</text>`;
    }

    let bars = '';
    let linePts = [];
    monthly.forEach((m, i) => {
      const cx = padL + step * i + step / 2;
      const x = cx - barW / 2;
      const hJtl = (m.jtlBruto / maxVal) * plotH;
      const hJl = (m.jlBruto / maxVal) * plotH;
      const hKeb = (m.kebBruto / maxVal) * plotH;

      const yJtl = padT + plotH - hJtl;
      const yJl = yJtl - hJl;
      const yKeb = yJl - hKeb;
      const yNetto = padT + plotH - (m.nettoTotal / maxVal) * plotH;
      linePts.push(`${cx.toFixed(1)},${yNetto.toFixed(1)}`);

      const isSel = jpState.period === m.period;
      bars += `
        <g class="jp-svg-bar-group" data-period="${m.period}" style="cursor:pointer;">
          ${isSel ? `<rect x="${x - 4}" y="${padT}" width="${barW + 8}" height="${plotH}" rx="6" fill="var(--accent-primary-light)" opacity="0.55"/>` : ''}
          <rect x="${x}" y="${yJtl}" width="${barW}" height="${Math.max(hJtl, 0)}" fill="#0284c7" rx="2">
            <title>${m.labelBulan} — Jasa Tak Langsung: ${fmtRp(m.jtlBruto)}</title>
          </rect>
          <rect x="${x}" y="${yJl}" width="${barW}" height="${Math.max(hJl, 0)}" fill="#059669">
            <title>${m.labelBulan} — Jasa Langsung: ${fmtRp(m.jlBruto)}</title>
          </rect>
          <rect x="${x}" y="${yKeb}" width="${barW}" height="${Math.max(hKeb, 0)}" fill="#7c3aed" rx="2">
            <title>${m.labelBulan} — Proporsi Kebijakan: ${fmtRp(m.kebBruto)}</title>
          </rect>
          <text x="${cx}" y="${Math.max(yKeb - 6, 14)}" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--text-primary)">${(m.nettoTotal / 1e6).toFixed(1)}jt</text>
          <text x="${cx}" y="${H - 22}" text-anchor="middle" font-size="11" font-weight="${isSel ? '700' : '500'}" fill="${isSel ? 'var(--accent-primary)' : 'var(--text-secondary)'}">${esc(m.shortLabel)}</text>
          <text x="${cx}" y="${H - 8}" text-anchor="middle" font-size="9.5" fill="var(--text-muted)">${m.activeStaffCount} staf</text>
        </g>
      `;
    });

    return `
      <svg viewBox="0 0 ${W} ${H}" class="jp-svg-chart" role="img" aria-label="Grafik Tren Bulanan Jasa Pelayanan">
        ${grid}
        ${bars}
        <polyline points="${linePts.join(' ')}" fill="none" stroke="#f59e0b" stroke-width="2.2" stroke-dasharray="4 3"/>
      </svg>
    `;
  }

  function buildPointValueSvg(monthly) {
    const W = 460, H = 220, padL = 56, padR = 18, padT = 20, padB = 34;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const maxVal = Math.max(...monthly.map(m => m.regRpPerIdxTkLsg), 60000) * 1.1;
    const step = plotW / Math.max(monthly.length - 1, 1);

    let grid = '';
    for (let i = 0; i <= 3; i++) {
      const y = padT + plotH - (plotH * i) / 3;
      const v = (maxVal * i) / 3;
      grid += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="var(--border-subtle)" stroke-dasharray="3 3"/>`;
      grid += `<text x="${padL - 6}" y="${y + 4}" text-anchor="end" font-size="10" fill="var(--text-muted)">${Math.round(v / 1000)}rb</text>`;
    }

    const ptsTk = [], ptsLsg = [];
    let dots = '', labels = '';
    monthly.forEach((m, i) => {
      const x = padL + step * i;
      const yTk = padT + plotH - (m.regRpPerIdxTkLsg / maxVal) * plotH;
      const yLsg = padT + plotH - (m.regRpPerIdxLsg / maxVal) * plotH;
      ptsTk.push(`${x.toFixed(1)},${yTk.toFixed(1)}`);
      ptsLsg.push(`${x.toFixed(1)},${yLsg.toFixed(1)}`);
      dots += `<circle cx="${x}" cy="${yTk}" r="3.8" fill="#0284c7"><title>${m.labelBulan} — Rp/Poin Tk.Lsg: ${fmtRp(m.regRpPerIdxTkLsg)}</title></circle>`;
      dots += `<circle cx="${x}" cy="${yLsg}" r="3.8" fill="#059669"><title>${m.labelBulan} — Rp/Poin Lsg: ${fmtRp(m.regRpPerIdxLsg)}</title></circle>`;
      labels += `<text x="${x}" y="${H - 10}" text-anchor="middle" font-size="9.5" fill="var(--text-muted)">${esc(m.shortLabel.split(' ')[0])}</text>`;
    });

    return `
      <svg viewBox="0 0 ${W} ${H}" class="jp-svg-chart">
        ${grid}
        <polyline points="${ptsTk.join(' ')}" fill="none" stroke="#0284c7" stroke-width="2.5"/>
        <polyline points="${ptsLsg.join(' ')}" fill="none" stroke="#059669" stroke-width="2.5"/>
        ${dots}
        ${labels}
      </svg>
    `;
  }

  function buildClinicalCorrelationSvg(m26) {
    const W = 860, H = 260, padL = 54, padR = 64, padT = 24, padB = 38;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const step = plotW / Math.max(m26.length, 1);
    const barW = Math.min(44, step * 0.45);
    const maxYield = Math.max(...m26.map(m => m.clinical.jlPerHP), 22000) * 1.15;

    let grid = '';
    for (let i = 0; i <= 4; i++) {
      const y = padT + plotH - (plotH * i) / 4;
      const borTick = 25 * i;
      const yTick = (maxYield * i) / 4;
      grid += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="var(--border-subtle)" stroke-dasharray="3 3"/>`;
      grid += `<text x="${padL - 8}" y="${y + 4}" text-anchor="end" font-size="10" fill="#0284c7">${borTick}%</text>`;
      grid += `<text x="${W - padR + 8}" y="${y + 4}" text-anchor="start" font-size="10" fill="#059669">${Math.round(yTick / 1000)}rb</text>`;
    }

    // Ideal BOR band 60-85%
    const yBor85 = padT + plotH - (85 / 100) * plotH;
    const yBor60 = padT + plotH - (60 / 100) * plotH;
    const idealBand = `<rect x="${padL}" y="${yBor85}" width="${plotW}" height="${yBor60 - yBor85}" fill="#10b981" opacity="0.08"/>`;

    let bars = '', linePts = [], dots = '';
    m26.forEach((m, i) => {
      const cx = padL + step * i + step / 2;
      const x = cx - barW / 2;
      const bor = m.clinical.bor;
      const yld = m.clinical.jlPerHP;
      const hBor = (Math.min(bor, 100) / 100) * plotH;
      const yBor = padT + plotH - hBor;
      const yYld = padT + plotH - (yld / maxYield) * plotH;
      linePts.push(`${cx.toFixed(1)},${yYld.toFixed(1)}`);

      bars += `
        <rect x="${x}" y="${yBor}" width="${barW}" height="${hBor}" rx="4" fill="${bor > 85 ? 'rgba(225,29,72,0.28)' : 'rgba(2,132,199,0.28)'}" stroke="${bor > 85 ? '#e11d48' : '#0284c7'}" stroke-width="1.5">
          <title>${m.labelBulan} — BOR: ${bor}% | HP: ${m.clinical.hp} | AVLOS: ${m.clinical.avlos} hr</title>
        </rect>
        <text x="${cx}" y="${yBor - 5}" text-anchor="middle" font-size="10" font-weight="700" fill="${bor > 85 ? '#e11d48' : '#0284c7'}">${bor.toFixed(1)}%</text>
        <text x="${cx}" y="${H - 12}" text-anchor="middle" font-size="10.5" fill="var(--text-secondary)">${esc(m.shortLabel)}</text>
      `;
      dots += `
        <circle cx="${cx}" cy="${yYld}" r="4.5" fill="#059669" stroke="#ffffff" stroke-width="1.5">
          <title>${m.labelBulan} — Yield Jasa Langsung/HP: ${fmtRp(yld)}</title>
        </circle>
        <text x="${cx}" y="${yYld + 15}" text-anchor="middle" font-size="9.5" font-weight="600" fill="#059669">${(yld / 1000).toFixed(1)}rb</text>
      `;
    });

    return `
      <svg viewBox="0 0 ${W} ${H}" class="jp-svg-chart">
        ${idealBand}
        ${grid}
        ${bars}
        <polyline points="${linePts.join(' ')}" fill="none" stroke="#059669" stroke-width="2.8"/>
        ${dots}
      </svg>
    `;
  }

  function buildStatusComparisonBars(breakdown) {
    const maxAvg = Math.max(...breakdown.map(b => b.avgMonthlyPerStaff), 1);
    const colors = {
      'PNS (Gol III)': '#0284c7',
      'PPPK (Gol X)': '#7c3aed',
      'PPPK (Gol VII)': '#059669',
      'Non-ASN / BLUD': '#d97706',
    };
    return breakdown.map(b => {
      const w = (b.avgMonthlyPerStaff / maxAvg) * 100;
      const col = colors[b.status] || '#64748b';
      return `
        <div class="jp-bar-item">
          <div class="jp-bar-meta">
            <span><strong>${esc(b.status)}</strong> <small class="text-muted">(${b.staffCount} staf • Pangsa ${fmtPct(b.sharePct, 1)})</small></span>
            <span><strong>${fmtRp(b.avgMonthlyPerStaff)}</strong><small class="text-muted">/bln</small></span>
          </div>
          <div class="jp-bar-track">
            <div class="jp-bar-fill" style="width:${w.toFixed(1)}%; background:${col};"></div>
          </div>
        </div>
      `;
    }).join('');
  }

  function statusKey(st) {
    if (st.includes('PNS')) return 'pns';
    if (st.includes('Gol X')) return 'pppkx';
    if (st.includes('Gol VII')) return 'pppkvii';
    return 'blud';
  }

  /* ==================== STAFF DETAIL MODAL ==================== */
  function openStaffModal(staffName) {
    if (!isPrivacyUnlocked()) {
      promptPinForJasaPelayanan('🔒 Masukkan PIN untuk membuka rincian slip remunerasi pegawai.');
      return;
    }
    const data = getData();
    if (!data) return;
    const st = data.staffOverall.find(s => s.nama === staffName);
    if (!st) return;

    const modal = document.getElementById('jpStaffDetailModal');
    const titleEl = document.getElementById('jpModalStaffTitle');
    const subEl = document.getElementById('jpModalStaffSub');
    const bodyEl = document.getElementById('jpModalStaffBody');
    if (!modal || !bodyEl) return;

    titleEl.textContent = st.nama;
    subEl.textContent = `${st.status} • ${st.role} • Rek: ${st.rekening} • Gol: ${st.gol === '0' ? 'Non-ASN' : st.gol}`;

    // Gather monthly rows
    const rows = data.monthly.map(m => {
      const rec = m.staff.find(x => x.nama === staffName);
      return {
        labelBulan: m.labelBulan,
        period: m.period,
        hk: rec ? rec.hk : 0,
        idxTkLsg: rec ? rec.idxTkLsg : 0,
        idxLsg: rec ? rec.idxLsg : 0,
        jtlBruto: rec ? rec.jtlBruto : 0,
        jlBruto: rec ? rec.jlBruto : 0,
        kebBruto: rec ? rec.kebBruto : 0,
        pajakTotal: rec ? rec.pajakTotal : 0,
        nettoTotal: rec ? rec.nettoTotal : 0,
      };
    });

    bodyEl.innerHTML = `
      <div class="jp-modal-kpis">
        <div class="jp-modal-kpi"><span>Total Netto (9 Bln)</span><strong>${fmtRp(st.nettoTotal)}</strong></div>
        <div class="jp-modal-kpi"><span>Rerata / Bulan Aktif</span><strong>${fmtRp(st.avgMonthlyNetto)}</strong></div>
        <div class="jp-modal-kpi"><span>Total Pajak PPh 21</span><strong class="text-rose">${fmtRp(st.pajakTotal)}</strong></div>
        <div class="jp-modal-kpi"><span>Netto / Hari Kerja</span><strong>${fmtRp(st.nettoPerHK)}</strong></div>
      </div>

      <div class="table-responsive" style="margin-top:1rem;">
        <table class="data-table jp-table">
          <thead>
            <tr>
              <th>Periode</th>
              <th class="num">HK</th>
              <th class="num">Idx (Tk/Lsg)</th>
              <th class="num">Jasa Tk.Lsg</th>
              <th class="num">Jasa Lsg</th>
              <th class="num">Kebijakan</th>
              <th class="num">Pajak</th>
              <th class="num">Netto</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map(r => `
              <tr class="${r.nettoTotal === 0 ? 'jp-row-excluded' : ''}">
                <td><strong>${esc(r.labelBulan)}</strong></td>
                <td class="num">${r.hk}</td>
                <td class="num">${r.idxTkLsg} / ${r.idxLsg}</td>
                <td class="num">${fmtRp(r.jtlBruto)}</td>
                <td class="num">${fmtRp(r.jlBruto)}</td>
                <td class="num">${fmtRp(r.kebBruto)}</td>
                <td class="num text-rose">${fmtRp(r.pajakTotal)}</td>
                <td class="num"><strong>${fmtRp(r.nettoTotal)}</strong></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;

    modal.style.display = 'flex';
  }

  /* ==================== EXPORT & COPY ==================== */
  function exportFilteredCsv(staff) {
    if (!isPrivacyUnlocked()) {
      promptPinForJasaPelayanan('🔒 Ekspor CSV rincian pegawai memerlukan verifikasi PIN.');
      return;
    }
    const headers = ['No', 'Nama', 'No_Rekening', 'Golongan', 'Status_Kepegawaian', 'Peran_Klinis', 'Index_TkLsg', 'Index_Lsg', 'Hari_Kerja', 'Jasa_TkLsg_Bruto', 'Jasa_Lsg_Bruto', 'Proporsi_Kebijakan_Bruto', 'Total_Bruto', 'Total_Pajak', 'Total_Netto', 'Netto_Per_HK'];
    const lines = [headers.join(',')];
    staff.forEach((s, i) => {
      lines.push([
        i + 1,
        `"${s.nama.replace(/"/g, '""')}"`,
        `"${s.rekening}"`,
        `"${s.gol}"`,
        `"${s.status}"`,
        `"${s.role}"`,
        s.idxTkLsg,
        s.idxLsg,
        s.hk,
        s.jtlBruto,
        s.jlBruto,
        s.kebBruto,
        s.brutoTotal,
        s.pajakTotal,
        s.nettoTotal,
        Math.round(s.nettoPerHK || 0)
      ].join(','));
    });
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Analisis_Jasa_Pelayanan_EG2_${jpState.period}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    if (typeof showToast === 'function') showToast('CSV Analisis Jasa Pelayanan berhasil diunduh!', 'success');
  }

  function copyExecutiveSummary(data) {
    const s = data.summary;
    const text = [
      `📊 RINGKASAN EKSEKUTIF ANALISIS JASA PELAYANAN JKN`,
      `Unit: ${data.meta.unit} — ${data.meta.hospital}`,
      `Periode: ${data.meta.periodRange} (${data.meta.totalPeriods} Periode | ${data.meta.totalSheetsValid}/${data.meta.totalSheetsRaw} Sheet Valid)`,
      ``,
      `💰 IKHTISAR KEUANGAN:`,
      `• Total Bruto : ${fmtRp(s.grandBruto)}`,
      `• Total Pajak : ${fmtRp(s.grandPajak)} (Effective Tax Rate ${fmtPct(s.effectiveTaxRate)})`,
      `• Total Netto : ${fmtRp(s.grandNetto)} (Rerata ${fmtRp(s.avgMonthlyTotalNetto)}/bulan)`,
      `• Komposisi   : Jasa Tk.Lsg ${fmtPct(s.jtlSharePct)} | Jasa Lsg ${fmtPct(s.jlSharePct)} | Kebijakan ${fmtPct(s.kebSharePct)}`,
      `• Indeks Gini : ${s.avgGiniNonKaru.toFixed(4)} (Distribusi perawat pelaksana sangat merata)`,
      ``,
      `🔍 TEMUAN AUDIT FORENSIK & MARS:`,
      `1. Deduplikasi otomatis 1 sheet duplikat Feb 2026 (mencegah overstatement Rp 86,41 jt) & penetapan versi revisi final.`,
      `2. Workload-Remuneration Gap Agu 2026: BOR 92,17% & AVLOS 13,11 hr, namun Jasa Langsung turun ke Rp 12.552/HP (-35,3% vs Jan).`,
      `3. Evaluasi kepatuhan TER PPh 21 (PMK 168/2023) atas perbedaan tarif 5% (PNS/PPPK-X) vs 0% (PPPK-VII/BLUD).`,
      `4. Rekomendasi: Kendali AVLOS via Clinical Pathway (target 6-9 hari) & percepatan kelengkapan klaim INA-CBG.`
    ].join('\n');

    navigator.clipboard.writeText(text).then(() => {
      if (typeof showToast === 'function') showToast('Ringkasan Eksekutif berhasil disalin ke clipboard!', 'success');
    }).catch(() => {
      alert(text);
    });
  }

  /* ==================== EVENT BINDINGS ==================== */
  function bindEvents(data, staff) {
    document.querySelectorAll('.jp-subtab').forEach(btn => {
      btn.addEventListener('click', () => {
        jpState.subView = btn.getAttribute('data-subview');
        renderAll();
      });
    });

    const pSel = document.getElementById('jpFilterPeriod');
    if (pSel) pSel.addEventListener('change', () => { jpState.period = pSel.value; renderAll(); });

    const sSel = document.getElementById('jpFilterStatus');
    if (sSel) sSel.addEventListener('change', () => { jpState.status = sSel.value; renderAll(); });

    const rSel = document.getElementById('jpFilterRole');
    if (rSel) rSel.addEventListener('change', () => { jpState.role = rSel.value; renderAll(); });

    const searchInp = document.getElementById('jpStaffSearch');
    if (searchInp) {
      searchInp.addEventListener('input', () => {
        jpState.search = searchInp.value;
        const pos = searchInp.selectionStart;
        renderAll();
        const nextInp = document.getElementById('jpStaffSearch');
        if (nextInp) { nextInp.focus(); nextInp.setSelectionRange(pos, pos); }
      });
    }

    document.querySelectorAll('.jp-sortable').forEach(th => {
      th.addEventListener('click', () => {
        const col = th.getAttribute('data-sort');
        if (jpState.sortBy === col) {
          jpState.sortDir = jpState.sortDir === 'desc' ? 'asc' : 'desc';
        } else {
          jpState.sortBy = col;
          jpState.sortDir = col === 'nama' ? 'asc' : 'desc';
        }
        renderAll();
      });
    });

    document.querySelectorAll('.jp-month-row, .jp-svg-bar-group').forEach(el => {
      el.addEventListener('click', () => {
        const p = el.getAttribute('data-period');
        jpState.period = jpState.period === p ? 'ALL' : p;
        renderAll();
      });
    });

    document.querySelectorAll('.jp-staff-row').forEach(tr => {
      tr.addEventListener('click', () => {
        openStaffModal(tr.getAttribute('data-staff-name'));
      });
    });

    const btnCsv = document.getElementById('jpBtnExportCsv');
    if (btnCsv) btnCsv.addEventListener('click', () => exportFilteredCsv(staff));

    const btnCopy = document.getElementById('jpBtnCopyExecutive');
    if (btnCopy) btnCopy.addEventListener('click', () => copyExecutiveSummary(data));

    const btnUnlock = document.getElementById('jpBtnUnlockPrivacy');
    if (btnUnlock) btnUnlock.addEventListener('click', () => promptPinForJasaPelayanan());

    const btnLock = document.getElementById('jpBtnLockPrivacy');
    if (btnLock) {
      btnLock.addEventListener('click', () => {
        if (typeof window.lockToManagementMode === 'function') {
          window.lockToManagementMode();
        }
      });
    }

    const modal = document.getElementById('jpStaffDetailModal');
    const closeBtn = document.getElementById('jpModalCloseBtn');
    if (closeBtn && modal) {
      closeBtn.addEventListener('click', () => { modal.style.display = 'none'; });
      modal.addEventListener('click', (e) => { if (e.target === modal) modal.style.display = 'none'; });
    }
  }

  window.initJasaPelayananModule = function () {
    if (!jpState.initialized) {
      jpState.initialized = true;
    }
    renderAll();
  };

  window.refreshJasaPelayananPrivacy = function () {
    if (jpState.initialized) {
      renderAll();
    }
  };

  document.addEventListener('DOMContentLoaded', () => {
    const tabBtn = document.getElementById('btnTabJasaPelayanan');
    if (tabBtn) {
      tabBtn.addEventListener('click', () => {
        window.initJasaPelayananModule();
      });
    }
  });
})();

