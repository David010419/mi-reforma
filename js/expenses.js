'use strict';
/* =========================================================
   Gastos del proyecto + Control Hipoteca Autopromotor (Disposiciones,
   Carencia, Distribución por Partida y Simulador Post-Carencia / Euríbor)
   ========================================================= */
const Expenses = (() => {
  const STATUS = [
    { id: 'Pagado', color: '#10b981' },
    { id: 'Pendiente', color: '#f59e0b' },
    { id: 'Parcial', color: '#3b82f6' },
    { id: 'Previsto', color: '#94a3b8' },
    { id: 'Cancelado', color: '#ef4444' },
  ];
  const HEADERS = [
    'Fecha', 'Disposición / Origen', 'Categoría / Partida',
    'Proveedor / Concepto', 'Importe', 'Estado',
    'Nº Factura / Justificante', 'Restante',
  ];
  const ui = { tab: 'control', q: '', cat: '', origin: '', status: '', sort: 'date_desc', showAllCats: false };
  let root, content;
  const S = () => Store.state;
  const L = () => S().loan;
  const statusColor = (st) => (STATUS.find((x) => x.id.toLowerCase() === String(st || '').toLowerCase()) || { color: '#64748b' }).color;
  const fmtPct = (n, d = 1) => fmtNum(n, d) + '%';

  /* ---------- Fórmulas financieras (sistema francés) ---------- */
  function pmt(annualPct, months, principal) {
    if (principal <= 0 || months <= 0) return 0;
    const r = (annualPct / 100) / 12;
    if (r === 0) return principal / months;
    return principal * (r / (1 - Math.pow(1 + r, -months)));
  }
  function remainingBalance(annualPct, totalMonths, paidMonths, principal) {
    if (principal <= 0 || totalMonths <= 0) return 0;
    const n = Math.min(paidMonths, totalMonths);
    const r = (annualPct / 100) / 12;
    if (r === 0) return Math.max(0, principal * (1 - n / totalMonths));
    const q = pmt(annualPct, totalMonths, principal);
    const f = Math.pow(1 + r, n);
    return Math.max(0, principal * f - q * ((f - 1) / r));
  }

  /* Normaliza nombres de disposición para cruzar "Disp. 1", "Disp 1", "Disposición 1" */
  function normDisp(s) {
    const k = String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
    const m = k.match(/disp(?:osicion|\.)?\s*(\d+)/);
    return m ? 'disp:' + m[1] : k;
  }

  function expenseMetrics(e) {
    const st = String(e?.status || '').trim().toLowerCase();
    if (st === 'cancelado' || st === 'anulado') return { paid: 0, pending: 0, total: 0, cancelled: true };
    const amt = Math.max(0, num(e?.amount, 0));
    const hasRem = e?.remaining !== null && e?.remaining !== undefined && e?.remaining !== '';
    const remVal = hasRem ? Math.max(0, num(e.remaining, 0)) : null;
    const hasAgreed = e?.totalAgreed !== null && e?.totalAgreed !== undefined && e?.totalAgreed !== '';
    const agreed = hasAgreed ? Math.max(0, num(e.totalAgreed, 0)) : null;
    let paid = 0, pending = 0;
    if (st === 'pendiente' || st === 'previsto') {
      paid = 0;
      pending = remVal !== null && remVal > 0 ? remVal : (amt > 0 ? amt : (agreed || 0));
    } else {
      paid = amt;
      if (remVal !== null) pending = remVal;
      else if (agreed !== null && agreed > paid) pending = Math.round((agreed - paid) * 100) / 100;
      else pending = 0;
    }
    return { paid, pending, total: Math.round((paid + pending) * 100) / 100, cancelled: false };
  }

  function totals() {
    const list = S().expenses || [];
    let paid = 0, pending = 0, total = 0, docsCount = 0;
    const pendingItems = [];
    list.forEach((e) => {
      if (e.attachment) docsCount++;
      const m = expenseMetrics(e);
      if (m.cancelled) return;
      paid += m.paid;
      pending += m.pending;
      total += m.total;
      if (m.pending > 0.004) pendingItems.push({ e, paid: m.paid, pending: m.pending, total: m.total });
    });
    pendingItems.sort((a, b) => b.pending - a.pending || (a.e.date || '').localeCompare(b.e.date || ''));
    const loan = L();
    const dispensed = (loan?.dispositions || []).reduce((a, d) => a + num(d.amount, 0), 0);
    const budget = num(S().project.budget, 0) || num(loan?.capital, 0);
    const liquidity = dispensed - paid;
    return {
      paid, pending, total, budget, dispensed,
      remaining: budget - paid,
      remainingAll: budget - total,
      liquidity,
      netAfterPending: liquidity - pending,
      count: list.length,
      docsCount,
      pendingItems,
    };
  }

  async function processInvoiceFile(file) {
    if (!file) return null;
    const name = String(file.name || 'factura');
    const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(name);
    if (isPdf) {
      const dataUrl = await new Promise((resolve, reject) => {
        const fr = new FileReader();
        fr.onload = () => resolve(String(fr.result || ''));
        fr.onerror = () => reject(new Error('No se pudo leer el archivo PDF'));
        fr.readAsDataURL(file);
      });
      return { dataUrl, ext: 'pdf', mime: 'application/pdf', name };
    }
    if (/^image\//i.test(file.type) || /\.(jpe?g|png|webp|gif|bmp|heic)$/i.test(name)) {
      try {
        const compressed = await Obra.compressImage(file, 1600, 0.80);
        return { dataUrl: compressed, ext: 'jpg', mime: 'image/jpeg', name };
      } catch (_) {
        const dataUrl = await new Promise((resolve, reject) => {
          const fr = new FileReader();
          fr.onload = () => resolve(String(fr.result || ''));
          fr.onerror = () => reject(new Error('No se pudo leer la imagen'));
          fr.readAsDataURL(file);
        });
        const ext = (name.split('.').pop() || 'jpg').toLowerCase();
        return { dataUrl, ext, mime: file.type || 'image/jpeg', name };
      }
    }
    throw new Error('Formato no soportado. Sube un PDF (.pdf) o una imagen (.jpg, .png…).');
  }

  function openExpenseAttachment(item) {
    if (!item || !item.attachment) return;
    const sub = [
      item.concept,
      item.category,
      item.invoice ? `Nº ${item.invoice}` : '',
      fmtMoney2(expenseMetrics(item).total || item.amount),
      fmtDate(item.date, true),
    ].filter(Boolean).join(' · ');
    PhotoStore.openAttachmentModal(item.attachment, {
      title: item.concept ? `Factura · ${item.concept}` : 'Factura / Justificante',
      fileName: item.attachmentName || (item.invoice ? `${item.invoice}` : `factura-${item.id}`),
      mime: item.attachmentMime || '',
      subtitle: sub,
    });
  }

  function quickAttachToExpense(item) {
    if (!item) return;
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = '.pdf,application/pdf,image/*';
    inp.style.display = 'none';
    document.body.appendChild(inp);
    inp.addEventListener('change', async () => {
      const f = inp.files && inp.files[0];
      inp.remove();
      if (!f) return;
      try {
        toast('Guardando documento adjunto…', 'info');
        const proc = await processInvoiceFile(f);
        const ref = await PhotoStore.saveAttachment(proc.dataUrl, {
          customId: 'fac_' + item.id,
          folder: 'data/facturas',
          ext: proc.ext,
        });
        item.attachment = ref;
        item.attachmentName = proc.name;
        item.attachmentMime = proc.mime;
        Store.save();
        render();
        toast(`${proc.ext === 'pdf' ? 'Factura PDF' : 'Foto de factura'} adjuntada en «<b>${esc(item.concept || item.category)}</b>»`, 'success');
      } catch (err) {
        toast(esc(err.message || 'No se pudo adjuntar el archivo'), 'error');
      }
    });
    inp.click();
  }

  function withComputedRemaining(list) {
    const budget = num(S().project.budget, 0) || num(L()?.capital, 0);
    const chrono = [...list].sort((a, b) => (a.date || '').localeCompare(b.date || '') || (a.created || 0) - (b.created || 0));
    let running = budget;
    const map = new Map();
    chrono.forEach((e) => {
      const st = String(e.status || '').toLowerCase();
      if (st !== 'cancelado' && st !== 'anulado') running -= num(e.amount, 0);
      map.set(e.id, e.remaining !== null && e.remaining !== undefined && e.remaining !== '' ? num(e.remaining, running) : running);
    });
    return map;
  }

  function init() {
    root = $('#view-gastos');
    root.innerHTML = `
      <header class="view-head">
        <div><h1>Gastos e Hipoteca</h1><p class="sub" id="eSub"></p></div>
        <div class="head-actions">
          <div class="seg" id="eTabSeg">
            <button data-tab="control">${icon('bank', 16)}<span>Control Hipoteca</span></button>
            <button data-tab="registro">${icon('receipt', 16)}<span>Registro de Gastos</span></button>
          </div>
          <button class="btn" id="eCatsBtn" title="Crear, renombrar o gestionar partidas y categorías">${icon('tag', 16)}<span>Partidas</span></button>
          <button class="btn" id="eImport">${icon('upload', 16)}<span>Importar Excel</span></button>
          <button class="btn" id="eExport">${icon('download', 16)}<span>Exportar</span></button>
          <button class="btn primary" id="eNew">${icon('plus', 16)}<span>Nuevo gasto</span></button>
        </div>
      </header>
      <div id="eContent"></div>`;
    content = $('#eContent');
    bind();
  }

  function bind() {
    $('#eTabSeg').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-tab]'); if (!b) return;
      ui.tab = b.dataset.tab; render();
    });
    $('#eNew').addEventListener('click', () => openForm(null));
    $('#eCatsBtn').addEventListener('click', () => openCategoriesModal());
    $('#eImport').addEventListener('click', openImportModal);
    $('#eExport').addEventListener('click', exportExcel);

    content.addEventListener('input', (e) => {
      const t = e.target;
      if (t.id === 'eSearch') { ui.q = t.value; renderRegistryBody(); return; }
      if (t.dataset.lf) {
        const k = t.dataset.lf;
        L()[k] = Math.max(0, num(t.value, 0));
        if (t.type === 'range') {
          const other = content.querySelector(`input[type="number"][data-lf="${k}"]`);
          if (other) other.value = L()[k];
        } else if (k === 'euribor') {
          const sl = content.querySelector(`input[type="range"][data-lf="euribor"]`);
          if (sl) sl.value = clamp(L()[k], 0, 6);
        }
        Store.save();
        updateControlLive();
        return;
      }
      if (t.dataset.df) {
        const d = L().dispositions.find((x) => x.id === t.closest('[data-did]').dataset.did);
        if (!d) return;
        d[t.dataset.df] = t.dataset.df === 'amount' ? Math.max(0, num(t.value, 0)) : t.value;
        Store.save();
        updateControlLive();
      }
    });

    content.addEventListener('change', (e) => {
      const t = e.target;
      if (t.id === 'eCat') { ui.cat = t.value; render(); }
      else if (t.id === 'eOrigin') { ui.origin = t.value; render(); }
      else if (t.id === 'eStatus') { ui.status = t.value; render(); }
      else if (t.id === 'eSort') { ui.sort = t.value; render(); }
      else if (t.dataset.lf || t.dataset.df) render();
    });

    content.addEventListener('click', (e) => {
      const b = e.target.closest('[data-ea]'); if (!b) return;
      const act = b.dataset.ea;
      const id = b.closest('[data-id]')?.dataset.id;
      const item = (S().expenses || []).find((x) => x.id === id);
      if (act === 'edit' && item) openForm(item);
      else if (act === 'del' && item) {
        if (!confirm(`¿Eliminar el gasto «${item.concept || item.category}» (${fmtMoney2(item.amount)})?`)) return;
        S().expenses = S().expenses.filter((x) => x.id !== id);
        Store.save(); render(); toast('Gasto eliminado');
      } else if (act === 'toggleStatus' && item) {
        const m = expenseMetrics(item);
        if (String(item.status).toLowerCase() === 'pagado') {
          item.status = 'Pendiente';
        } else {
          if (num(item.amount, 0) <= 0 && m.pending > 0) {
            item.amount = m.pending;
            item.remaining = null;
          }
          item.status = 'Pagado';
        }
        Store.save(); render();
      } else if (act === 'viewAtt' && item) {
        openExpenseAttachment(item);
      } else if (act === 'quickAttach' && item) {
        quickAttachToExpense(item);
      } else if (act === 'payPending' && item) {
        openPayPendingModal(item);
      } else if (act === 'import') openImportModal();
      else if (act === 'new') openForm(null);
      else if (act === 'addDisp') {
        L().dispositions.push({ id: uid(), name: `Disp. ${L().dispositions.length + 1}`, date: '', milestone: '', amount: 0 });
        Store.save(); render();
      } else if (act === 'delDisp') {
        const did = b.closest('[data-did]').dataset.did;
        if (L().dispositions.length <= 1) return;
        if (!confirm('¿Eliminar esta fila de disposición?')) return;
        L().dispositions = L().dispositions.filter((x) => x.id !== did);
        Store.save(); render();
      } else if (act === 'filterOrigin') {
        ui.origin = b.dataset.val || ''; ui.cat = ''; ui.tab = 'registro'; render();
      } else if (act === 'filterCat') {
        ui.cat = b.dataset.val || ''; ui.origin = ''; ui.tab = 'registro'; render();
      } else if (act === 'goRegistry') {
        ui.tab = 'registro'; render();
      } else if (act === 'manageCats') {
        openCategoriesModal();
      } else if (act === 'toggleAllCats') {
        ui.showAllCats = !ui.showAllCats; render();
      }
    });
  }

  function render() {
    if (!root) return;
    $$('#eTabSeg button').forEach((b) => b.classList.toggle('active', b.dataset.tab === ui.tab));
    const t = totals();
    $('#eSub').innerHTML = `${t.count} gastos · Pagado <b>${fmtMoney2(t.paid)}</b>${t.pending > 0 ? ` · Pendiente <b class="warn-txt">${fmtMoney2(t.pending)}</b>` : ''}${t.dispensed ? ` · Dispuesto <b>${fmtMoney2(t.dispensed)}</b>` : ''}${t.docsCount ? ` · <b>${t.docsCount}</b> factura${t.docsCount === 1 ? '' : 's'} PDF/foto` : ''}`;
    if (ui.tab === 'control') renderControl();
    else renderRegistry();
  }

  /* ---------- Pestaña 1: Control Hipoteca y Disposiciones ---------- */
  function computeLoan() {
    const loan = L();
    const list = (S().expenses || []).filter((e) => !/^(cancelado|anulado)$/i.test(String(e.status || '')));
    let paidTotal = 0, pendingTotal = 0, totalCommitted = 0;
    list.forEach((e) => {
      const m = expenseMetrics(e);
      paidTotal += m.paid;
      pendingTotal += m.pending;
      totalCommitted += m.total;
    });
    const totalSpent = paidTotal;

    // Gastos pagados agrupados por disposición normalizada
    const spentByDisp = new Map();
    list.forEach((e) => {
      const m = expenseMetrics(e);
      const k = normDisp(e.origin);
      spentByDisp.set(k, (spentByDisp.get(k) || 0) + m.paid);
    });

    const totalMonths = Math.max(1, Math.round(num(loan.totalYears, 30) * 12));
    const carenciaM = clamp(Math.round(num(loan.carenciaMonths, 18)), 0, totalMonths - 1);
    const amortM = Math.max(1, totalMonths - carenciaM);
    const fixedM = clamp(Math.round(num(loan.fixedMonths, 18)), 0, amortM);
    const varM = Math.max(1, amortM - fixedM);
    const rateCar = num(loan.rateCarencia, 3.75);
    const rateFix = num(loan.rateFixed, 2.75);
    const euribor = num(loan.euribor, 2.10);
    const diff = num(loan.differential, 0.69);
    const rateVar = euribor + diff;
    const capital = num(loan.capital, 0);

    let acc = 0, totalDispSpent = 0;
    const rows = loan.dispositions.map((d) => {
      const amt = num(d.amount, 0);
      acc += amt;
      const spent = spentByDisp.get(normDisp(d.name)) || 0;
      if (amt > 0 || spent > 0) totalDispSpent += spent;
      const cuotaCar = acc * (rateCar / 100) / 12;
      const cuotaFix = pmt(rateFix, amortM, acc);
      const capVivo = remainingBalance(rateFix, amortM, fixedM, acc);
      const cuotaVar = pmt(rateVar, varM, capVivo);
      return {
        d, amt, acc, spent,
        restante: amt - spent,
        cuotaCar, cuotaFix, capVivo, cuotaVar,
        incVar: cuotaVar - cuotaCar,
      };
    });

    const dispensed = acc;
    const currentCarencia = dispensed * (rateCar / 100) / 12;
    const currentFixed = pmt(rateFix, amortM, dispensed);
    const currentCapVivo = remainingBalance(rateFix, amortM, fixedM, dispensed);
    const currentVar = pmt(rateVar, varM, currentCapVivo);
    const pendingBank = Math.max(0, capital - dispensed);
    const liquidity = dispensed - paidTotal;

    // Distribución por partida (incluye partidas importadas, partidas con gasto/presupuesto y partidas personalizadas recién creadas)
    const allCats = Store.allCategories();
    const baseSet = new Set(DEFAULT_CATS.map((x) => x.toLowerCase()));
    const byCat = new Map();
    allCats.forEach((c) => {
      const bAmt = Store.getCategoryBudget(c);
      if (ui.showAllCats || !baseSet.has(c.toLowerCase()) || bAmt > 0) byCat.set(c, { paid: 0, pending: 0 });
    });
    list.forEach((e) => {
      const m = expenseMetrics(e);
      const rawC = String(e.category || '').trim() || 'General';
      const match = allCats.find((c) => c.toLowerCase() === rawC.toLowerCase()) || rawC;
      const cur = byCat.get(match) || { paid: 0, pending: 0 };
      cur.paid += m.paid;
      cur.pending += m.pending;
      byCat.set(match, cur);
    });
    const parts = [...byCat.entries()].map(([name, v]) => {
      const committed = v.paid + v.pending;
      const bInfo = Store.categoryBudgetInfo(name);
      const budget = bInfo.amount;
      const pctBudget = budget > 0 ? (committed / budget) * 100 : 0;
      return {
        name,
        amount: v.paid,
        paid: v.paid,
        pending: v.pending,
        committed,
        budget,
        budgetSource: bInfo.source,
        pctBudget,
        pctSpent: totalCommitted > 0 ? (committed / totalCommitted) * 100 : 0,
        pctDisp: dispensed > 0 ? (v.paid / dispensed) * 100 : 0,
      };
    }).sort((a, b) => (b.committed - a.committed) || (b.budget - a.budget) || a.name.localeCompare(b.name));

    return {
      loan, capital, dispensed, pendingBank, liquidity, paidTotal, pendingTotal, totalCommitted, totalSpent, totalDispSpent,
      rateCar, rateFix, euribor, diff, rateVar,
      totalMonths, carenciaM, amortM, fixedM, varM,
      currentCarencia, currentFixed, currentCapVivo, currentVar,
      rows, parts,
    };
  }

  function renderControl() {
    const c = computeLoan();
    const l = c.loan;
    const pctDisp = c.capital > 0 ? (c.dispensed / c.capital) * 100 : 0;
    const pctPend = c.capital > 0 ? (c.pendingBank / c.capital) * 100 : 0;

    content.innerHTML = `
      <div class="loan-top">
        <div class="card loan-params-card">
          <div class="lp-row">
            <label class="field"><span>Capital Concedido (€)</span><input type="number" step="1000" data-lf="capital" value="${c.capital}"></label>
            <label class="field"><span>Tipo Interés Anual Carencia (%)</span><input type="number" step="0.05" data-lf="rateCarencia" value="${c.rateCarencia}"></label>
            <div class="field"><span>Tipo Interés Mensual</span><div class="stat-box" id="lcMonthly">${fmtPct(c.rateCarencia / 12, 4)}</div></div>
          </div>
        </div>
        <div class="exp-kpis" id="lcKpis">
          ${controlKpisHTML(c, pctDisp, pctPend)}
        </div>
      </div>

      <div class="loan-grid">
        <section class="card lcard span-wide">
          <header class="lcard-head">
            <h3>${icon('calendar', 18)} 1. Calendario de disposiciones y evolución de cuota mensual</h3>
            <button class="btn sm" data-ea="addDisp">${icon('plus', 14)} Añadir disposición</button>
          </header>
          <div class="exp-table-wrap">
            <table class="exp-table loan-table">
              <thead>
                <tr>
                  <th>Disposición</th>
                  <th>Fecha</th>
                  <th>Hito / Certificación de Obra</th>
                  <th class="num">Importe Dispuesto</th>
                  <th class="num">Saldo Acumulado</th>
                  <th class="num">Cuota Mensual (${fmtPct(c.rateCar, 2)})</th>
                  <th class="num">Total Gastado</th>
                  <th class="num">Saldo Restante</th>
                  <th></th>
                </tr>
              </thead>
              <tbody id="lcDispBody">${dispRowsHTML(c)}</tbody>
              <tfoot id="lcDispFoot">${dispFootHTML(c)}</tfoot>
            </table>
          </div>
          <div class="mob-cards" id="lcDispCards">${dispCardsHTML(c)}</div>
          <p class="muted small lcard-note">${icon('hint', 14)} Los gastos con columna <i>Disposición / Origen</i> igual a <b>Disp. 1</b>, <b>Disp. 2</b>, etc. se suman automáticamente aquí. Pulsa en el gasto para filtrarlos en <button class="link-btn" data-ea="goRegistry">Registro de Gastos</button>.</p>
        </section>

        <section class="card lcard">
          <header class="lcard-head">
            <h3>${icon('layers', 18)} 2. Distribución y presupuesto por partida</h3>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              <button class="btn sm ghost" data-ea="toggleAllCats">${ui.showAllCats ? 'Ocultar base a 0 €' : `Ver todas (${Store.allCategories().length})`}</button>
              <button class="btn sm" data-ea="manageCats">${icon('tag', 14)} Partidas y objetivos</button>
            </div>
          </header>
          ${c.parts.length ? `<div class="exp-table-wrap">
            <table class="exp-table mini-part">
              <thead><tr><th>Categoría / Partida</th><th class="num">Pagado / Pend.</th><th class="num">Objetivo</th><th class="num">% Ejec.</th></tr></thead>
              <tbody>
                ${c.parts.map((p) => {
                  const barPct = p.budget > 0 ? Math.min(100, p.pctBudget) : Math.min(100, p.pctSpent);
                  const barCol = p.budget > 0 ? (p.pctBudget > 100 ? '#ef4444' : p.pctBudget > 85 ? '#f59e0b' : '#10b981') : catColor(p.name);
                  return `<tr class="clickable-row" data-ea="filterCat" data-val="${esc(p.name)}">
                    <td><div class="part-name"><i style="--c:${catColor(p.name)}"></i><span>${esc(p.name)}</span></div><div class="part-bar"><i style="width:${barPct}%;background:${barCol}"></i></div></td>
                    <td class="num nowrap"><b>${fmtMoney2(p.paid)}</b>${p.pending > 0 ? `<br><small class="warn-txt">+${fmtMoney2(p.pending)} pend.</small>` : ''}</td>
                    <td class="num nowrap">${p.budget > 0 ? fmtMoney(p.budget) : '<span class="muted">—</span>'}</td>
                    <td class="num nowrap ${p.budget > 0 && p.pctBudget > 100 ? 'danger-txt' : ''}">${p.budget > 0 ? fmtPct(p.pctBudget, 0) : fmtPct(p.pctSpent, 1)}</td>
                  </tr>`;
                }).join('')}
              </tbody>
              <tfoot>
                <tr><td><b>TOTAL COMPROMETIDO</b></td><td class="num nowrap"><b>${fmtMoney2(c.paidTotal)}</b>${c.pendingTotal > 0 ? `<br><small class="warn-txt">+${fmtMoney2(c.pendingTotal)}</small>` : ''}</td><td class="num nowrap"><b>${fmtMoney2(c.totalCommitted)}</b></td><td class="num"><b>${fmtPct(c.dispensed > 0 ? (c.paidTotal / c.dispensed) * 100 : 0, 1)}</b></td></tr>
              </tfoot>
            </table>
          </div>
          <div class="mob-cards part-cards">
            ${c.parts.map((p) => {
              const barPct = p.budget > 0 ? Math.min(100, p.pctBudget) : Math.min(100, p.pctSpent);
              const barCol = p.budget > 0 ? (p.pctBudget > 100 ? '#ef4444' : p.pctBudget > 85 ? '#f59e0b' : '#10b981') : catColor(p.name);
              return `<button class="part-mob-row" data-ea="filterCat" data-val="${esc(p.name)}">
                <div class="pm-top"><div class="part-name"><i style="--c:${catColor(p.name)}"></i><span>${esc(p.name)}</span></div><b>${fmtMoney2(p.paid)}${p.pending > 0 ? ` <small class="warn-txt">(+${fmtMoney(p.pending)})</small>` : ''}</b></div>
                <div class="part-bar"><i style="width:${barPct}%;background:${barCol}"></i></div>
                <div class="pm-sub"><span>${p.budget > 0 ? `Objetivo: ${fmtMoney(p.budget)} (${fmtPct(p.pctBudget, 0)})` : `${fmtPct(p.pctSpent, 1)} s/ total`}</span><span>${fmtPct(p.pctDisp, 1)} s/ disp.</span></div>
              </button>`;
            }).join('')}
            <div class="part-mob-tot"><span>TOTAL PAGADO / COMPROMETIDO</span><b>${fmtMoney2(c.paidTotal)} / ${fmtMoney2(c.totalCommitted)}</b></div>
          </div>` : '<p class="muted empty-sm">Aún no hay gastos registrados.</p>'}
        </section>
      </div>

      <section class="card lcard" style="margin-top:16px">
        <header class="lcard-head">
          <h3>${icon('sliders', 18)} 3. Parámetros de amortización post-carencia y Euríbor</h3>
        </header>
        <div class="amort-grid">
          <label class="field"><span>Plazo Total (años)</span><input type="number" step="1" min="1" max="50" data-lf="totalYears" value="${l.totalYears}"></label>
          <label class="field"><span>Periodo Carencia (meses)</span><input type="number" step="1" min="0" max="60" data-lf="carenciaMonths" value="${l.carenciaMonths}"></label>
          <label class="field"><span>Tipo Fijo Post-Carencia (%)</span><input type="number" step="0.05" data-lf="rateFixed" value="${l.rateFixed}"></label>
          <label class="field"><span>Duración Tipo Fijo (meses)</span><input type="number" step="1" min="0" max="360" data-lf="fixedMonths" value="${l.fixedMonths}"></label>
          <label class="field euribor-field">
            <span>Euríbor Estimado (%) · Simulador</span>
            <div class="eur-ctrl">
              <input type="number" step="0.05" data-lf="euribor" value="${l.euribor}">
              <input type="range" min="0" max="6" step="0.05" data-lf="euribor" value="${clamp(l.euribor, 0, 6)}">
            </div>
          </label>
          <label class="field"><span>Diferencial Hipoteca (%)</span><input type="number" step="0.01" data-lf="differential" value="${l.differential}"></label>
        </div>
        <div class="amort-pills" id="lcAmortPills">${amortPillsHTML(c)}</div>
      </section>

      <section class="card lcard" style="margin-top:16px">
        <header class="lcard-head">
          <h3>${icon('trend', 18)} 4. Simulación de cuotas según capital dispuesto (post-carencia y periodo variable)</h3>
        </header>
        <div class="exp-table-wrap">
          <table class="exp-table">
            <thead>
              <tr>
                <th>Disposición</th>
                <th class="num">Capital Acumulado</th>
                <th class="num">Carencia (${fmtPct(c.rateCar, 2)})<br><small>Meses 1 a ${c.carenciaM}</small></th>
                <th class="num">Periodo Fijo (${fmtPct(c.rateFix, 2)})<br><small>Meses ${c.carenciaM + 1} a ${c.carenciaM + c.fixedM}</small></th>
                <th class="num">Capital Vivo<br><small>Tras tramo fijo</small></th>
                <th class="num">Tipo Variable<br><small>Euríbor + ${fmtPct(c.diff, 2)}</small></th>
                <th class="num">Periodo Variable (${fmtNum(c.varM / 12, 0)} años)<br><small>Meses ${c.carenciaM + c.fixedM + 1} a ${c.totalMonths}</small></th>
                <th class="num">Incremento vs Carencia<br><small>€/mes</small></th>
              </tr>
            </thead>
            <tbody id="lcSimBody">${simBodyHTML(c)}</tbody>
            <tfoot id="lcSimFoot">${simFootHTML(c)}</tfoot>
          </table>
        </div>
        <div class="mob-cards" id="lcSimCards">${simCardsHTML(c)}</div>
      </section>`;
  }

  function controlKpisHTML(c, pctDisp, pctPend) {
    const netAfter = c.liquidity - c.pendingTotal;
    return `
      <div class="card ekpi"><span>TOTAL DISPUESTO</span><b>${fmtMoney2(c.dispensed)}</b><small>Dispuesto: ${fmtPct(pctDisp, 1)} del total</small></div>
      <div class="card ekpi"><span>CUOTA MENSUAL (CARENCIA)</span><b class="accent-txt">${fmtMoney2(c.currentCarencia)}</b><small>Intereses s/ dispuesto (${fmtPct(c.rateCar, 2)})</small></div>
      <div class="card ekpi"><span>PAGOS COMPROMETIDOS PEND.</span><b class="${c.pendingTotal > 0 ? 'warn-txt' : 'ok-txt'}">${fmtMoney2(c.pendingTotal)}</b><small>${netAfter < 0 ? `Faltan ${fmtMoney2(Math.abs(netAfter))} de liquidez` : `Disponible banco: ${fmtPct(pctPend, 1)}`}</small></div>
      <div class="card ekpi"><span>LIQUIDEZ EN CUENTA</span><b class="${c.liquidity < 0 ? 'danger-txt' : 'ok-txt'}">${fmtMoney2(c.liquidity)}</b><small>Tras pendientes: <b class="${netAfter < 0 ? 'danger-txt' : 'ok-txt'}">${fmtMoney2(netAfter)}</b></small></div>`;
  }

  function dispRowsHTML(c) {
    return c.rows.map((r) => `<tr data-did="${r.d.id}">
      <td><input class="cell-inp sm-w" data-df="name" value="${esc(r.d.name)}"></td>
      <td><input class="cell-inp date-w" type="date" data-df="date" value="${esc(r.d.date || '')}"></td>
      <td><input class="cell-inp wide-w" data-df="milestone" value="${esc(r.d.milestone || '')}" placeholder="Hito / certificación…"></td>
      <td class="num"><input class="cell-inp num-w" type="number" step="100" data-df="amount" value="${r.amt || ''}" placeholder="0"></td>
      <td class="num nowrap">${r.amt > 0 ? fmtMoney2(r.acc) : '—'}</td>
      <td class="num nowrap">${r.amt > 0 ? fmtMoney2(r.cuotaCar) : '—'}</td>
      <td class="num nowrap">${r.spent > 0 ? `<button class="link-btn" data-ea="filterOrigin" data-val="${esc(r.d.name)}" title="Ver gastos de ${esc(r.d.name)}">${fmtMoney2(r.spent)}</button>` : (r.amt > 0 ? fmtMoney2(0) : '—')}</td>
      <td class="num nowrap ${r.restante < 0 ? 'danger-txt' : ''}">${(r.amt > 0 || r.spent > 0) ? fmtMoney2(r.restante) : '—'}</td>
      <td class="act"><button class="icon-btn sm" data-ea="delDisp" title="Eliminar fila">${icon('x', 14)}</button></td>
    </tr>`).join('');
  }

  function dispFootHTML(c) {
    const rest = c.dispensed - c.totalDispSpent;
    return `<tr>
      <td colspan="3"><b>TOTAL DISPUESTO / CUOTA ACTUAL</b></td>
      <td class="num nowrap"><b>${fmtMoney2(c.dispensed)}</b></td>
      <td class="num nowrap"><b>${fmtMoney2(c.dispensed)}</b></td>
      <td class="num nowrap"><b class="accent-txt">${fmtMoney2(c.currentCarencia)}</b></td>
      <td class="num nowrap"><b>${fmtMoney2(c.totalDispSpent)}</b></td>
      <td class="num nowrap"><b class="${rest < 0 ? 'danger-txt' : 'ok-txt'}">${fmtMoney2(rest)}</b></td>
      <td></td>
    </tr>`;
  }

  function amortPillsHTML(c) {
    return `
      <div><span>Plazo Amortización</span><b>${c.amortM} meses</b></div>
      <div><span>Plazo Variable</span><b>${c.varM} meses (${fmtNum(c.varM / 12, 1)} años)</b></div>
      <div><span>Tipo Variable Estimado</span><b class="accent-txt">${fmtPct(c.rateVar, 2)}</b></div>
      <div><span>Cuota Actual Carencia</span><b>${fmtMoney2(c.currentCarencia)}</b></div>
      <div><span>Diferencial Tipo Fijo</span><b>${fmtPct(c.rateCar - c.rateFix, 2)}</b></div>`;
  }

  function simBodyHTML(c) {
    return c.rows.map((r) => `<tr>
      <td><b>${esc(r.d.name)}</b></td>
      <td class="num nowrap">${r.amt > 0 ? fmtMoney2(r.acc) : '—'}</td>
      <td class="num nowrap">${r.amt > 0 ? fmtMoney2(r.cuotaCar) : '—'}</td>
      <td class="num nowrap">${r.amt > 0 ? fmtMoney2(r.cuotaFix) : '—'}</td>
      <td class="num nowrap">${r.amt > 0 ? fmtMoney2(r.capVivo) : '—'}</td>
      <td class="num nowrap">${r.amt > 0 ? fmtPct(c.rateVar, 2) : '—'}</td>
      <td class="num nowrap"><b>${r.amt > 0 ? fmtMoney2(r.cuotaVar) : '—'}</b></td>
      <td class="num nowrap ${r.incVar > 0 ? 'warn-txt' : 'ok-txt'}">${r.amt > 0 ? (r.incVar >= 0 ? '+' : '') + fmtMoney2(r.incVar) : '—'}</td>
    </tr>`).join('');
  }

  function simFootHTML(c) {
    const inc = c.currentVar - c.currentCarencia;
    return `<tr>
      <td><b>CUOTA ACTUAL</b></td>
      <td class="num nowrap"><b>${fmtMoney2(c.dispensed)}</b></td>
      <td class="num nowrap"><b>${fmtMoney2(c.currentCarencia)}</b></td>
      <td class="num nowrap"><b>${fmtMoney2(c.currentFixed)}</b></td>
      <td class="num nowrap"><b>${fmtMoney2(c.currentCapVivo)}</b></td>
      <td class="num nowrap"><b>${fmtPct(c.rateVar, 2)}</b></td>
      <td class="num nowrap"><b class="accent-txt">${fmtMoney2(c.currentVar)}</b></td>
      <td class="num nowrap"><b class="${inc > 0 ? 'warn-txt' : 'ok-txt'}">${inc >= 0 ? '+' : ''}${fmtMoney2(inc)}</b></td>
    </tr>`;
  }

  function dispCardsHTML(c) {
    const restTot = c.dispensed - c.totalDispSpent;
    return c.rows.map((r) => `<article class="mob-card" data-did="${r.d.id}">
      <div class="mc-row-top">
        <input class="mc-name" data-df="name" value="${esc(r.d.name)}">
        <input class="mc-date" type="date" data-df="date" value="${esc(r.d.date || '')}">
        <button class="icon-btn sm" data-ea="delDisp" title="Eliminar">${icon('x', 15)}</button>
      </div>
      <input class="mc-mile" data-df="milestone" value="${esc(r.d.milestone || '')}" placeholder="Hito / certificación de obra…">
      <label class="mc-amt-wrap"><span>Importe dispuesto (€)</span><input type="number" step="100" data-df="amount" value="${r.amt || ''}" placeholder="0"></label>
      <div class="ec-grid">
        <div><span>Acumulado</span><b data-mc="acc">${r.amt > 0 ? fmtMoney2(r.acc) : '—'}</b></div>
        <div><span>Cuota carencia</span><b data-mc="car" class="accent-txt">${r.amt > 0 ? fmtMoney2(r.cuotaCar) : '—'}</b></div>
        <div><span>Gastado</span><b>${r.spent > 0 ? `<button class="link-btn" data-ea="filterOrigin" data-val="${esc(r.d.name)}">${fmtMoney2(r.spent)}</button>` : (r.amt > 0 ? fmtMoney2(0) : '—')}</b></div>
        <div><span>Saldo restante</span><b data-mc="rest" class="${r.restante < 0 ? 'danger-txt' : ''}">${(r.amt > 0 || r.spent > 0) ? fmtMoney2(r.restante) : '—'}</b></div>
      </div>
    </article>`).join('') + `
    <div class="mob-card tot" id="lcDispTotCard">
      <div class="mc-tot-head"><b>TOTAL DISPUESTO</b><b class="accent-txt">${fmtMoney2(c.dispensed)}</b></div>
      <div class="ec-grid">
        <div><span>Cuota actual</span><b class="accent-txt">${fmtMoney2(c.currentCarencia)}</b></div>
        <div><span>Total gastado</span><b>${fmtMoney2(c.totalDispSpent)}</b></div>
        <div><span>Saldo restante</span><b class="${restTot < 0 ? 'danger-txt' : 'ok-txt'}">${fmtMoney2(restTot)}</b></div>
      </div>
    </div>`;
  }

  function simCardsHTML(c) {
    const active = c.rows.filter((r) => r.amt > 0);
    const incTot = c.currentVar - c.currentCarencia;
    return active.map((r) => `<article class="mob-card">
      <div class="mc-tot-head"><b>${esc(r.d.name)}</b><b>${fmtMoney2(r.acc)}</b></div>
      <div class="ec-grid">
        <div><span>Carencia (${fmtPct(c.rateCar, 2)})</span><b>${fmtMoney2(r.cuotaCar)}/mes</b></div>
        <div><span>Periodo fijo (${fmtPct(c.rateFix, 2)})</span><b>${fmtMoney2(r.cuotaFix)}/mes</b></div>
        <div><span>Capital vivo</span><b>${fmtMoney2(r.capVivo)}</b></div>
        <div><span>Variable (${fmtPct(c.rateVar, 2)})</span><b class="accent-txt">${fmtMoney2(r.cuotaVar)}/mes</b></div>
        <div><span>Incremento vs carencia</span><b class="${r.incVar > 0 ? 'warn-txt' : 'ok-txt'}">${r.incVar >= 0 ? '+' : ''}${fmtMoney2(r.incVar)}/mes</b></div>
      </div>
    </article>`).join('') + `
    <div class="mob-card tot">
      <div class="mc-tot-head"><b>CUOTA ACTUAL</b><b>${fmtMoney2(c.dispensed)}</b></div>
      <div class="ec-grid">
        <div><span>Carencia</span><b>${fmtMoney2(c.currentCarencia)}/mes</b></div>
        <div><span>Periodo fijo</span><b>${fmtMoney2(c.currentFixed)}/mes</b></div>
        <div><span>Capital vivo</span><b>${fmtMoney2(c.currentCapVivo)}</b></div>
        <div><span>Variable (${fmtPct(c.rateVar, 2)})</span><b class="accent-txt">${fmtMoney2(c.currentVar)}/mes</b></div>
        <div><span>Incremento</span><b class="${incTot > 0 ? 'warn-txt' : 'ok-txt'}">${incTot >= 0 ? '+' : ''}${fmtMoney2(incTot)}/mes</b></div>
      </div>
    </div>`;
  }

  function updateControlLive() {
    if (ui.tab !== 'control') return;
    const c = computeLoan();
    const pctDisp = c.capital > 0 ? (c.dispensed / c.capital) * 100 : 0;
    const pctPend = c.capital > 0 ? (c.pendingBank / c.capital) * 100 : 0;
    const m = $('#lcMonthly'); if (m) m.textContent = fmtPct(c.rateCarencia / 12, 4);
    const k = $('#lcKpis'); if (k) k.innerHTML = controlKpisHTML(c, pctDisp, pctPend);
    const df = $('#lcDispFoot'); if (df) df.innerHTML = dispFootHTML(c);
    const ap = $('#lcAmortPills'); if (ap) ap.innerHTML = amortPillsHTML(c);
    const sb = $('#lcSimBody'); if (sb) sb.innerHTML = simBodyHTML(c);
    const sf = $('#lcSimFoot'); if (sf) sf.innerHTML = simFootHTML(c);
    const sc = $('#lcSimCards'); if (sc) sc.innerHTML = simCardsHTML(c);
    const dtc = $('#lcDispTotCard');
    if (dtc) {
      const restTot = c.dispensed - c.totalDispSpent;
      dtc.innerHTML = `<div class="mc-tot-head"><b>TOTAL DISPUESTO</b><b class="accent-txt">${fmtMoney2(c.dispensed)}</b></div>
        <div class="ec-grid">
          <div><span>Cuota actual</span><b class="accent-txt">${fmtMoney2(c.currentCarencia)}</b></div>
          <div><span>Total gastado</span><b>${fmtMoney2(c.totalDispSpent)}</b></div>
          <div><span>Saldo restante</span><b class="${restTot < 0 ? 'danger-txt' : 'ok-txt'}">${fmtMoney2(restTot)}</b></div>
        </div>`;
    }
    // Actualizar columnas calculadas en filas y tarjetas sin perder el foco
    c.rows.forEach((r) => {
      const tr = content.querySelector(`tr[data-did="${r.d.id}"]`);
      if (tr) {
        const tds = tr.querySelectorAll('td');
        if (tds[4]) tds[4].textContent = r.amt > 0 ? fmtMoney2(r.acc) : '—';
        if (tds[5]) tds[5].textContent = r.amt > 0 ? fmtMoney2(r.cuotaCar) : '—';
        if (tds[7]) { tds[7].textContent = (r.amt > 0 || r.spent > 0) ? fmtMoney2(r.restante) : '—'; tds[7].className = 'num nowrap ' + (r.restante < 0 ? 'danger-txt' : ''); }
      }
      const mc = content.querySelector(`article[data-did="${r.d.id}"]`);
      if (mc) {
        const a = mc.querySelector('[data-mc="acc"]'), cr = mc.querySelector('[data-mc="car"]'), rs = mc.querySelector('[data-mc="rest"]');
        if (a) a.textContent = r.amt > 0 ? fmtMoney2(r.acc) : '—';
        if (cr) cr.textContent = r.amt > 0 ? fmtMoney2(r.cuotaCar) : '—';
        if (rs) { rs.textContent = (r.amt > 0 || r.spent > 0) ? fmtMoney2(r.restante) : '—'; rs.className = r.restante < 0 ? 'danger-txt' : ''; }
      }
    });
  }

  /* ---------- Pestaña 2: Registro de Gastos ---------- */
  function filtered() {
    const q = ui.q.toLowerCase().trim();
    const catLow = ui.cat ? ui.cat.trim().toLowerCase() : '';
    const list = (S().expenses || []).filter((e) => {
      if (catLow && String(e.category || '').trim().toLowerCase() !== catLow) return false;
      if (ui.origin && normDisp(e.origin) !== normDisp(ui.origin)) return false;
      if (ui.status && String(e.status || '').toLowerCase() !== ui.status.toLowerCase()) return false;
      if (q && ![e.date, e.origin, e.category, e.concept, e.status, e.invoice, e.notes, e.attachmentName].some((x) => String(x || '').toLowerCase().includes(q))) return false;
      return true;
    });
    if (ui.sort === 'date_desc') list.sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.created || 0) - (a.created || 0));
    else if (ui.sort === 'date_asc') list.sort((a, b) => (a.date || '').localeCompare(b.date || '') || (a.created || 0) - (b.created || 0));
    else if (ui.sort === 'amt_desc') list.sort((a, b) => expenseMetrics(b).total - expenseMetrics(a).total);
    else if (ui.sort === 'amt_asc') list.sort((a, b) => expenseMetrics(a).total - expenseMetrics(b).total);
    return list;
  }

  function renderRegistry() {
    const all = S().expenses || [];
    const t = totals();
    const cats = Store.allCategories();
    const origins = [...new Set([...(L().dispositions || []).map((d) => d.name), ...all.map((e) => String(e.origin || '').trim()).filter(Boolean)])];
    const statuses = [...new Set([...STATUS.map((s) => s.id), ...all.map((e) => String(e.status || '').trim()).filter(Boolean)])];

    content.innerHTML = `
      <div class="exp-kpis">
        <div class="card ekpi"><span>Presupuesto / Capital</span><b>${t.budget ? fmtMoney2(t.budget) : 'Sin definir'}</b><small><a href="#ajustes">Configurar en Ajustes</a></small></div>
        <div class="card ekpi"><span>Pagado</span><b class="accent-txt">${fmtMoney2(t.paid)}</b><small>${t.budget ? Math.round((t.paid / t.budget) * 100) + '% del presupuesto' : 'Gastos abonados'}</small></div>
        <div class="card ekpi"><span>Pendiente de pago</span><b class="${t.pending > 0 ? 'warn-txt' : 'ok-txt'}">${fmtMoney2(t.pending)}</b><small>${t.pendingItems.length ? `${t.pendingItems.length} pago${t.pendingItems.length === 1 ? '' : 's'} por liquidar` : 'Sin pagos pendientes'}</small></div>
        <div class="card ekpi"><span>Restante disponible</span><b class="${t.budget && t.remainingAll < 0 ? 'danger-txt' : 'ok-txt'}">${t.budget ? fmtMoney2(t.remainingAll) : '—'}</b><small>${t.dispensed ? `Liquidez en cuenta: ${fmtMoney2(t.liquidity)}` : 'Sobre presupuesto'}</small></div>
      </div>
      <div class="toolbar">
        <div class="search">${icon('search', 16)}<input id="eSearch" value="${esc(ui.q)}" placeholder="Buscar proveedor, concepto, factura, PDF, origen…"></div>
        <select id="eCat" title="Categoría / Partida"><option value="">Todas las partidas (${cats.length})</option>${cats.map((c) => `<option value="${esc(c)}" ${c.toLowerCase() === String(ui.cat || '').toLowerCase() && ui.cat ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
        <button class="btn sm" data-ea="manageCats" title="Crear o editar categorías / partidas y objetivos">${icon('tag', 14)} Partidas</button>
        <select id="eOrigin" title="Disposición / Origen"><option value="">Todos los orígenes</option>${origins.map((o) => `<option value="${esc(o)}" ${normDisp(o) === normDisp(ui.origin) && ui.origin ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>
        <select id="eStatus" title="Estado"><option value="">Todos los estados</option>${statuses.map((s) => `<option value="${esc(s)}" ${s.toLowerCase() === String(ui.status || '').toLowerCase() && ui.status ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select>
        <select id="eSort" title="Ordenar">
          <option value="date_desc" ${ui.sort === 'date_desc' ? 'selected' : ''}>Fecha (recientes primero)</option>
          <option value="date_asc" ${ui.sort === 'date_asc' ? 'selected' : ''}>Fecha (antiguos primero)</option>
          <option value="amt_desc" ${ui.sort === 'amt_desc' ? 'selected' : ''}>Importe (mayor a menor)</option>
          <option value="amt_asc" ${ui.sort === 'amt_asc' ? 'selected' : ''}>Importe (menor a mayor)</option>
        </select>
      </div>
      <div id="eRegBody"></div>`;
    renderRegistryBody();
  }

  function attachmentBadgeHTML(e) {
    if (e.attachment) {
      const isP = PhotoStore.isPdfRef(e.attachment, e.attachmentMime);
      const lbl = isP ? 'PDF' : 'Foto';
      const ic = isP ? 'pdf' : 'image';
      return `<button type="button" class="att-chip ${isP ? 'pdf' : 'img'}" data-ea="viewAtt" title="Abrir ${esc(e.attachmentName || lbl)}">${icon(ic, 13)}<span>${lbl}</span></button>`;
    }
    return `<button type="button" class="icon-btn sm att-upload-inline" data-ea="quickAttach" title="Subir PDF o foto de factura">${icon('paperclip', 14)}</button>`;
  }

  function renderRegistryBody() {
    const host = $('#eRegBody'); if (!host) return;
    const all = S().expenses || [];
    const list = filtered();
    if (!list.length) {
      host.innerHTML = `<div class="empty card">${icon('receipt', 42)}
        <h3>${all.length ? 'Ningún gasto coincide con los filtros' : 'Aún no hay gastos registrados'}</h3>
        <p>${all.length ? 'Prueba a limpiar los filtros de búsqueda.' : 'Añade un gasto manualmente o importa tu hoja de Excel (.xlsx, .csv o pegando celdas).'}</p>
        ${!all.length ? `<div class="empty-actions"><button class="btn primary" data-ea="import">${icon('upload', 16)} Importar Excel</button><button class="btn" data-ea="new">${icon('plus', 16)} Añadir gasto</button></div>` : ''}
      </div>`;
      return;
    }
    const sumPaid = list.reduce((a, e) => a + expenseMetrics(e).paid, 0);
    const sumPend = list.reduce((a, e) => a + expenseMetrics(e).pending, 0);

    host.innerHTML = `
      <div class="card exp-table-wrap">
        <table class="exp-table">
          <thead>
            <tr>
              <th>Fecha</th><th>Disposición / Origen</th><th>Categoría / Partida</th><th>Proveedor / Concepto</th>
              <th class="num">Pagado</th><th>Estado</th><th>Factura / Documento</th><th class="num">Pendiente pago</th><th class="act"></th>
            </tr>
          </thead>
          <tbody>
            ${list.map((e) => {
              const m = expenseMetrics(e);
              const col = statusColor(e.status);
              return `<tr data-id="${e.id}">
                <td class="nowrap">${esc(fmtDate(e.date) || e.date || '—')}</td>
                <td>${esc(e.origin || '—')}</td>
                <td><span class="tagc" style="--c:${catColor(e.category)}">${esc(e.category || 'General')}</span></td>
                <td class="exp-concept"><b>${esc(e.concept || '—')}</b>${m.pending > 0 && m.paid > 0 ? `<small class="muted">Total acordado: ${fmtMoney2(m.total)}</small>` : ''}${e.notes ? `<small>${esc(e.notes)}</small>` : ''}</td>
                <td class="num nowrap"><b>${fmtMoney2(m.paid)}</b></td>
                <td><button class="pill pill-btn" data-ea="toggleStatus" style="--c:${col}" title="Pulsa para alternar Pagado / Pendiente">${esc(e.status || 'Pagado')}</button></td>
                <td>
                  <div class="inv-cell">
                    ${e.invoice ? `<span class="mono">${esc(e.invoice)}</span>` : (!e.attachment ? '<span class="muted">—</span>' : '')}
                    ${attachmentBadgeHTML(e)}
                    ${e.attachment ? `<button type="button" class="icon-btn sm att-upload-inline" data-ea="quickAttach" title="Cambiar PDF / foto adjunta">${icon('paperclip', 13)}</button>` : ''}
                  </div>
                </td>
                <td class="num nowrap">
                  ${m.pending > 0.004
                    ? `<div class="pend-cell"><b class="warn-txt">${fmtMoney2(m.pending)}</b><button type="button" class="btn sm pay-btn" data-ea="payPending" title="Registrar pago de este importe pendiente">${icon('check', 13)} Liquidar</button></div>`
                    : `<span class="muted small">${m.cancelled ? 'Anulado' : 'Liquidado'}</span>`}
                </td>
                <td class="act">
                  <button class="icon-btn sm" data-ea="edit" title="Editar">${icon('edit', 15)}</button>
                  <button class="icon-btn sm" data-ea="del" title="Eliminar">${icon('trash', 15)}</button>
                </td>
              </tr>`;
            }).join('')}
          </tbody>
          <tfoot>
            <tr><td colspan="4"><b>Total mostrado (${list.length})</b></td><td class="num nowrap"><b>${fmtMoney2(sumPaid)}</b></td><td colspan="2"></td><td class="num nowrap"><b class="${sumPend > 0 ? 'warn-txt' : 'muted'}">${sumPend > 0 ? fmtMoney2(sumPend) : '0,00 €'}</b></td><td></td></tr>
          </tfoot>
        </table>
      </div>
      <div class="exp-cards">
        ${list.map((e) => {
          const m = expenseMetrics(e);
          const col = statusColor(e.status);
          return `<article class="card ecard" data-id="${e.id}">
            <div class="ec-top">
              <span class="tagc" style="--c:${catColor(e.category)}">${esc(e.category || 'General')}</span>
              <div style="display:flex;align-items:center;gap:6px">
                ${e.attachment ? attachmentBadgeHTML(e) : ''}
                <button class="pill pill-btn" data-ea="toggleStatus" style="--c:${col}">${esc(e.status || 'Pagado')}</button>
              </div>
            </div>
            <div class="ec-main" data-ea="edit">
              <div class="ec-title">${esc(e.concept || 'Sin concepto')}</div>
              <div class="ec-amount">${fmtMoney2(m.paid)}</div>
            </div>
            <div class="ec-grid">
              <div><span>Fecha</span><b>${esc(fmtDate(e.date) || e.date || '—')}</b></div>
              <div><span>Origen</span><b>${esc(e.origin || '—')}</b></div>
              <div><span>Factura</span><b class="mono">${esc(e.invoice || '—')}</b></div>
              <div><span>Pendiente</span><b class="${m.pending > 0 ? 'warn-txt' : 'ok-txt'}">${m.pending > 0 ? fmtMoney2(m.pending) : 'Liquidado'}</b></div>
            </div>
            <div class="ec-foot">
              ${m.pending > 0.004 ? `<button class="btn sm primary" data-ea="payPending">${icon('check', 14)} Liquidar</button>` : ''}
              ${e.attachment
                ? `<button class="btn sm ghost" data-ea="viewAtt">${icon(PhotoStore.isPdfRef(e.attachment, e.attachmentMime) ? 'pdf' : 'image', 14)} Ver factura</button>`
                : `<button class="btn sm ghost" data-ea="quickAttach">${icon('paperclip', 14)} Subir PDF/foto</button>`}
              <button class="btn sm ghost" data-ea="edit">${icon('edit', 14)} Editar</button>
              <button class="btn sm ghost danger-txt" data-ea="del">${icon('trash', 14)}</button>
            </div>
          </article>`;
        }).join('')}
      </div>`;
  }

  /* ---------- Gestor directo de Categorías / Partidas + Presupuesto Objetivo ---------- */
  function openCategoriesModal() {
    Modal.open({
      title: 'Partidas y Presupuestos Objetivo',
      wide: true,
      body: `<div class="callout" style="margin-bottom:12px">${icon('tag', 18)}
          <div>Gestiona tus <b>partidas existentes e importadas</b> y fija opcionalmente un <b>presupuesto objetivo (€)</b> para cada una. Si dejas el objetivo vacío, la app usará automáticamente el presupuesto marcado como <i>Elegido</i> en Obra.</div>
        </div>
        <div style="display:flex;gap:8px;margin-bottom:14px;flex-wrap:wrap">
          <input class="input" id="ecNewName" placeholder="Nombre de nueva partida (ej. Piscina, Energía solar…)" style="flex:1 1 220px">
          <input class="input" type="number" step="100" id="ecNewBudget" placeholder="Objetivo € (opcional)" style="width:165px">
          <button type="button" class="btn primary" id="ecAddBtn">${icon('plus', 16)} Crear partida</button>
        </div>
        <div id="ecListHost" style="max-height:54vh;overflow-y:auto;padding-right:2px"></div>`,
      foot: `<button class="btn primary" data-modal-close>Listo</button>`,
      onOpen(card) {
        const inp = $('#ecNewName', card), budInp = $('#ecNewBudget', card), host = $('#ecListHost', card);
        const drawList = () => {
          const cats = Store.allCategories();
          const exps = S().expenses || [];
          const tsks = S().tasks || [];
          host.innerHTML = `<div class="cat-list">${cats.map((c, idx) => {
            const cExps = exps.filter((e) => String(e.category || '').trim().toLowerCase() === c.toLowerCase());
            const sum = cExps.reduce((a, e) => a + expenseMetrics(e).total, 0);
            const nTask = tsks.filter((t) => String(t.category || '').trim().toLowerCase() === c.toLowerCase()).length;
            const bInfo = Store.categoryBudgetInfo(c);
            const manualVal = bInfo.source === 'manual' ? bInfo.amount : '';
            const autoPh = bInfo.source === 'quote' ? `Auto: ${fmtMoney(bInfo.amount)}` : (bInfo.source === 'tasks' ? `Tareas: ${fmtMoney(bInfo.amount)}` : 'Objetivo €');
            return `<div class="cat-item" data-cname="${esc(c)}" style="flex-wrap:wrap">
              <i style="--c:${catColor(c)}"></i>
              <input data-ec-rename="${esc(c)}" value="${esc(c)}" style="flex:1 1 150px" title="Edita el nombre y pulsa Enter o sal del campo">
              <input type="number" step="100" data-ec-budget="${esc(c)}" value="${manualVal}" placeholder="${esc(autoPh)}" style="width:135px" title="Presupuesto objetivo en € para esta partida">
              <small class="nowrap" style="min-width:110px;text-align:right">${cExps.length} gast. (${fmtMoney(sum)})${nTask ? ` · ${nTask}t` : ''}</small>
              <button class="icon-btn sm" data-ec-up="${idx}" title="Subir" ${idx === 0 ? 'disabled' : ''}>${icon('chevron', 15, 'up')}</button>
              <button class="icon-btn sm" data-ec-del="${esc(c)}" title="Eliminar partida">${icon('trash', 14)}</button>
            </div>`;
          }).join('')}</div>`;
        };
        drawList();

        const doAdd = () => {
          const raw = inp.value.trim();
          if (!raw) { inp.focus(); return; }
          const res = Store.addCategory(raw);
          if (budInp.value.trim() !== '') Store.setCategoryBudget(res.name, num(budInp.value, 0));
          if (!res.added && budInp.value.trim() === '') {
            toast(`La partida «<b>${esc(res.name)}</b>» ya existe`, 'warn');
            return;
          }
          inp.value = '';
          budInp.value = '';
          drawList();
          render();
          toast(`Partida «<b>${esc(res.name)}</b>» guardada`, 'success');
          inp.focus();
        };
        $('#ecAddBtn', card).addEventListener('click', doAdd);
        inp.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); doAdd(); } });
        budInp.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); doAdd(); } });

        host.addEventListener('change', (ev) => {
          if (ev.target.dataset.ecBudget !== undefined) {
            const cName = ev.target.dataset.ecBudget;
            Store.setCategoryBudget(cName, ev.target.value.trim() === '' ? 0 : num(ev.target.value, 0));
            render();
            toast(`Objetivo de «<b>${esc(cName)}</b>» actualizado`, 'success');
            return;
          }
          const oldName = ev.target.dataset.ecRename;
          if (!oldName) return;
          const nv = ev.target.value.trim();
          if (!nv) { ev.target.value = oldName; return; }
          const finalName = Store.renameCategory(oldName, nv);
          if (ui.cat === oldName) ui.cat = finalName;
          drawList();
          render();
          toast(`Partida actualizada a «<b>${esc(finalName)}</b>»`, 'success');
        });

        host.addEventListener('click', (ev) => {
          const upBtn = ev.target.closest('[data-ec-up]');
          if (upBtn) {
            const i = +upBtn.dataset.ecUp;
            Store.allCategories();
            if (i > 0) {
              const arr = S().categories;
              [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]];
              Store.save();
              drawList();
              render();
            }
            return;
          }
          const delBtn = ev.target.closest('[data-ec-del]');
          if (delBtn) {
            const c = delBtn.dataset.ecDel;
            const cats = Store.allCategories();
            if (cats.length <= 1) { toast('Debe existir al menos una partida', 'warn'); return; }
            const nExp = (S().expenses || []).filter((x) => x.category === c).length;
            const nTsk = (S().tasks || []).filter((x) => x.category === c).length;
            const fallback = cats.find((x) => x !== c) || 'General';
            if ((nExp || nTsk) && !confirm(`La partida «${c}» tiene ${nExp} gasto(s) y ${nTsk} tarea(s). Se moverán a «${fallback}». ¿Continuar?`)) return;
            Store.deleteCategory(c, fallback);
            if (ui.cat === c) ui.cat = '';
            drawList();
            render();
            toast(`Partida «${esc(c)}» eliminada`, 'info');
          }
        });
      },
    });
  }

  /* ---------- Liquidar / Registrar siguiente pago de un gasto con saldo pendiente ---------- */
  function openPayPendingModal(item) {
    if (!item) return;
    const m = expenseMetrics(item);
    if (m.pending <= 0) { openForm(item); return; }
    const origins = [...new Set([...(L().dispositions || []).map((d) => d.name), ...(S().expenses || []).map((x) => String(x.origin || '').trim()).filter(Boolean)])];
    const isZeroPaidRow = m.paid <= 0.004;
    let pendingAtt = null;

    Modal.open({
      title: `Registrar pago · ${esc(item.concept || item.category)}`,
      body: `<div class="callout" style="margin-bottom:12px">${icon('euro', 18)}
          <div>Pendiente actual de este proveedor/concepto: <b>${fmtMoney2(m.pending)}</b>${m.paid > 0 ? ` (ya pagado previamente: <b>${fmtMoney2(m.paid)}</b>)` : ''}.<br>
          ${isZeroPaidRow ? 'Al abonar se actualizará este gasto pendiente con el pago realizado.' : 'Se creará un nuevo asiento con su fecha y disposición, descontando automáticamente el saldo pendiente del asiento original.'}</div>
        </div>
        <form id="payPendForm" class="grid2">
          <label class="field"><span>Fecha del pago</span><input type="date" name="date" value="${localISO()}" required></label>
          <label class="field"><span>Importe a pagar ahora (€)</span><input type="number" step="0.01" min="0.01" name="payAmount" value="${m.pending}" required></label>
          <label class="field"><span>Disposición / Origen</span>
            <select name="origin">
              <option value="" ${!item.origin ? 'selected' : ''}>— Cuenta propia / Efectivo —</option>
              ${origins.map((o) => `<option value="${esc(o)}" ${o === item.origin ? 'selected' : ''}>${esc(o)}</option>`).join('')}
            </select>
          </label>
          <label class="field"><span>Nº Factura / Recibo</span><input name="invoice" value="${esc(isZeroPaidRow ? (item.invoice || '') : '')}" placeholder="Ej. FAC-2026-042"></label>
          ${!isZeroPaidRow ? `<label class="field span2"><span>Concepto del nuevo pago</span><input name="concept" value="${esc('Liquidación · ' + (item.concept || item.category))}" required></label>` : ''}
          <div class="field span2">
            <span>Factura en PDF o Foto (opcional)</span>
            <div class="imp-drop">
              <input type="file" id="ppAttInp" accept=".pdf,application/pdf,image/*" hidden>
              <button type="button" class="btn sm" id="ppAttBtn">${icon('paperclip', 14)} Subir PDF o foto de factura</button>
              <span class="muted small" id="ppAttLbl">Ningún archivo seleccionado</span>
            </div>
          </div>
        </form>`,
      foot: `<button class="btn" data-modal-close>Cancelar</button><button class="btn primary" id="ppConfirmBtn">${icon('check', 16)} Registrar pago</button>`,
      onOpen(card) {
        const inp = $('#ppAttInp', card), lbl = $('#ppAttLbl', card);
        $('#ppAttBtn', card).addEventListener('click', () => inp.click());
        inp.addEventListener('change', async () => {
          const f = inp.files && inp.files[0]; if (!f) return;
          try {
            pendingAtt = await processInvoiceFile(f);
            lbl.innerHTML = `<b>${esc(pendingAtt.name)}</b> (${pendingAtt.ext.toUpperCase()})`;
          } catch (err) { toast(esc(err.message), 'error'); }
        });
        $('#ppConfirmBtn', card).addEventListener('click', async () => {
          const form = $('#payPendForm', card); if (!form.reportValidity()) return;
          const btn = $('#ppConfirmBtn', card); btn.disabled = true;
          const fd = new FormData(form);
          const payNow = Math.max(0.01, num(fd.get('payAmount'), m.pending));
          const left = Math.max(0, Math.round((m.pending - payNow) * 100) / 100);
          const dt = String(fd.get('date') || localISO());
          const orig = String(fd.get('origin') || '').trim();
          const inv = String(fd.get('invoice') || '').trim();

          if (isZeroPaidRow) {
            item.date = dt;
            item.amount = payNow;
            if (orig) item.origin = orig;
            if (inv) item.invoice = inv;
            item.status = left > 0 ? 'Parcial' : 'Pagado';
            item.remaining = left > 0 ? left : null;
            if (pendingAtt) {
              item.attachment = await PhotoStore.saveAttachment(pendingAtt.dataUrl, { customId: 'fac_' + item.id, folder: 'data/facturas', ext: pendingAtt.ext });
              item.attachmentName = pendingAtt.name;
              item.attachmentMime = pendingAtt.mime;
            }
          } else {
            const nextExp = Object.assign(blankExpense(), {
              date: dt,
              origin: orig,
              category: item.category || 'General',
              concept: String(fd.get('concept') || ('Pago · ' + item.concept)).trim(),
              amount: payNow,
              status: 'Pagado',
              invoice: inv,
              remaining: null,
            });
            if (pendingAtt) {
              nextExp.attachment = await PhotoStore.saveAttachment(pendingAtt.dataUrl, { customId: 'fac_' + nextExp.id, folder: 'data/facturas', ext: pendingAtt.ext });
              nextExp.attachmentName = pendingAtt.name;
              nextExp.attachmentMime = pendingAtt.mime;
            }
            item.remaining = left > 0 ? left : null;
            S().expenses.unshift(nextExp);
          }
          Store.save(); Modal.close(); render();
          toast(left > 0 ? `Pago de ${fmtMoney2(payNow)} registrado (quedan ${fmtMoney2(left)} pendientes)` : `Pago de ${fmtMoney2(payNow)} liquidado por completo`, 'success');
        });
      },
    });
  }

  /* ---------- Formulario de alta / edición (con pagos fraccionados y PDF/Foto) ---------- */
  function openForm(item) {
    const isNew = !item;
    const e = item ? clone(item) : Object.assign(blankExpense(), { category: ui.cat || Store.allCategories()[0] || 'General' });
    const origins = [...new Set([...(L().dispositions || []).map((d) => d.name), ...(S().expenses || []).map((x) => String(x.origin || '').trim()).filter(Boolean)])];
    if (e.origin && !origins.includes(e.origin)) origins.push(e.origin);
    const cats = Store.allCategories();
    if (e.category && !cats.some((c) => c.toLowerCase() === e.category.toLowerCase())) cats.push(e.category);
    const curCat = cats.find((c) => c.toLowerCase() === String(e.category || '').toLowerCase()) || cats[0] || 'General';
    const curM = expenseMetrics(e);
    const initAgreed = e.totalAgreed !== null && e.totalAgreed !== undefined ? e.totalAgreed : (curM.pending > 0 && curM.paid > 0 ? curM.total : '');

    let attRef = e.attachment || '';
    let attName = e.attachmentName || '';
    let attMime = e.attachmentMime || '';
    let newAttFile = null; // { dataUrl, ext, mime, name }

    Modal.open({
      title: isNew ? 'Nuevo gasto / factura' : 'Editar gasto / factura',
      wide: true,
      body: `<form id="expForm" class="grid2">
        <label class="field"><span>Fecha</span><input type="date" name="date" value="${esc(e.date || localISO())}" required></label>
        <div class="field">
          <span>Disposición / Origen</span>
          <select id="expOriginSel" name="originSel">
            <option value="" ${!e.origin ? 'selected' : ''}>— Sin disposición / Cuenta propia —</option>
            ${origins.map((o) => `<option value="${esc(o)}" ${o === e.origin ? 'selected' : ''}>${esc(o)}</option>`).join('')}
            <option value="__new__">+ Otro origen / cuenta…</option>
          </select>
          <input id="expOriginNew" placeholder="Escribe el origen (ej. Cuenta común, Efectivo…)" style="display:none;margin-top:6px">
        </div>
        <div class="field">
          <span style="display:flex;justify-content:space-between;align-items:center">Categoría / Partida <button type="button" class="link-btn" id="expQuickNewCat" style="font-size:11.5px">+ Nueva partida</button></span>
          <select id="expCatSel" name="categorySel">
            ${cats.map((c) => `<option value="${esc(c)}" ${c === curCat ? 'selected' : ''}>${esc(c)}</option>`).join('')}
            <option value="__new__">+ Crear nueva categoría / partida…</option>
          </select>
          <input id="expCatNew" placeholder="Nombre de la nueva partida (ej. Piscina, Solar…)" style="display:none;margin-top:6px">
        </div>
        <label class="field"><span>Estado</span><select id="expStatusSel" name="status">${STATUS.map((s) => `<option value="${s.id}" ${s.id.toLowerCase() === String(e.status).toLowerCase() ? 'selected' : ''}>${s.id}</option>`).join('')}</select></label>

        <label class="field span2"><span>Proveedor / Concepto</span><input name="concept" value="${esc(e.concept)}" placeholder="Ej. Reformas López · Primer pago cocina (50%)" required></label>

        <div class="field span2 frac-box">
          <div class="frac-grid">
            <label class="field"><span>Importe pagado hoy (€)</span><input type="number" id="expAmtInp" name="amount" step="0.01" value="${e.amount !== '' && e.amount !== undefined ? e.amount : ''}" placeholder="0,00" required></label>
            <label class="field"><span>Total acordado (€, si es pago parcial)</span><input type="number" id="expAgreedInp" name="totalAgreed" step="0.01" value="${initAgreed}" placeholder="Opcional (ej. 7.727,50)"></label>
            <label class="field"><span>Restante pendiente de pagar (€)</span><input type="number" id="expRemInp" name="remaining" step="0.01" value="${e.remaining !== null && e.remaining !== undefined ? e.remaining : ''}" placeholder="0,00 (liquidado)"></label>
          </div>
          <small class="muted">Si pagas una señal (ej. 50%), escribe el <b>Total acordado</b> y se calculará solo lo que queda pendiente de pagar a ese proveedor.</small>
        </div>

        <label class="field"><span>Nº Factura / Justificante</span><input name="invoice" value="${esc(e.invoice)}" placeholder="Ej. FAC-2026-001"></label>
        <div class="field">
          <span>Factura / Ticket adjunto (PDF o Foto)</span>
          <div class="imp-drop" style="padding:7px 10px">
            <input type="file" id="expAttInp" accept=".pdf,application/pdf,image/*" hidden>
            <button type="button" class="btn sm" id="expAttPick">${icon('paperclip', 15)} <span id="expAttPickLbl">${attRef ? 'Cambiar PDF / foto' : 'Subir PDF o foto'}</span></button>
            <div id="expAttActions" style="display:inline-flex;gap:6px;align-items:center;flex-wrap:wrap"></div>
          </div>
        </div>

        <label class="field span2"><span>Notas</span><textarea name="notes" rows="2" placeholder="Condiciones de pago, vencimiento del resto, garantía…">${esc(e.notes || '')}</textarea></label>
      </form>`,
      foot: `<button class="btn" data-modal-close>Cancelar</button><button class="btn primary" id="expSaveBtn">${icon('check', 16)} Guardar</button>`,
      onOpen(card) {
        const form = $('#expForm', card);
        const catSel = $('#expCatSel', card), catNew = $('#expCatNew', card);
        const origSel = $('#expOriginSel', card), origNew = $('#expOriginNew', card);
        const amtInp = $('#expAmtInp', card), agreedInp = $('#expAgreedInp', card), remInp = $('#expRemInp', card), stSel = $('#expStatusSel', card);
        const attInp = $('#expAttInp', card), attActions = $('#expAttActions', card), attPickLbl = $('#expAttPickLbl', card);

        const renderAttState = () => {
          const curUrl = newAttFile ? newAttFile.dataUrl : attRef;
          const curName = newAttFile ? newAttFile.name : (attName || (attRef ? attRef.split('/').pop() : ''));
          const curMime = newAttFile ? newAttFile.mime : attMime;
          attPickLbl.textContent = curUrl ? 'Cambiar PDF / foto' : 'Subir PDF o foto';
          if (!curUrl) {
            attActions.innerHTML = '<span class="muted small">PDF o imagen</span>';
            return;
          }
          const isP = PhotoStore.isPdfRef(curUrl, curMime) || /\.pdf$/i.test(curName);
          attActions.innerHTML = `
            <button type="button" class="att-chip ${isP ? 'pdf' : 'img'}" id="expAttPreviewBtn" title="${esc(curName)}">
              ${icon(isP ? 'pdf' : 'image', 13)}<span>Ver ${isP ? 'PDF' : 'Foto'}${curName ? ' · ' + esc(curName.slice(0, 18)) : ''}</span>
            </button>
            <button type="button" class="icon-btn sm danger-txt" id="expAttRemoveBtn" title="Quitar adjunto">${icon('trash', 14)}</button>`;
          $('#expAttPreviewBtn', attActions)?.addEventListener('click', () => {
            PhotoStore.openAttachmentModal(curUrl, { title: curName || 'Factura adjunta', fileName: curName, mime: curMime });
          });
          $('#expAttRemoveBtn', attActions)?.addEventListener('click', () => {
            newAttFile = null; attRef = ''; attName = ''; attMime = '';
            attInp.value = '';
            renderAttState();
          });
        };
        renderAttState();

        $('#expAttPick', card).addEventListener('click', () => attInp.click());
        attInp.addEventListener('change', async () => {
          const f = attInp.files && attInp.files[0]; if (!f) return;
          try {
            newAttFile = await processInvoiceFile(f);
            renderAttState();
          } catch (err) {
            toast(esc(err.message || 'Archivo no válido'), 'error');
          }
        });

        const recomputeRem = () => {
          const agRaw = agreedInp.value.trim();
          if (agRaw === '') return;
          const ag = Math.max(0, num(agRaw, 0));
          const pd = Math.max(0, num(amtInp.value, 0));
          const rem = Math.max(0, Math.round((ag - pd) * 100) / 100);
          remInp.value = rem > 0 ? rem : '';
          if (pd === 0 && rem > 0) stSel.value = 'Pendiente';
          else if (pd > 0 && rem > 0 && stSel.value === 'Pendiente') stSel.value = 'Parcial';
        };
        agreedInp.addEventListener('input', recomputeRem);
        amtInp.addEventListener('input', () => { if (agreedInp.value.trim() !== '') recomputeRem(); });

        const syncCatNew = () => {
          const isN = catSel.value === '__new__';
          catNew.style.display = isN ? '' : 'none';
          catNew.required = isN;
          if (isN) setTimeout(() => catNew.focus(), 20);
        };
        catSel.addEventListener('change', syncCatNew);
        $('#expQuickNewCat', card).addEventListener('click', () => {
          catSel.value = '__new__';
          syncCatNew();
        });
        origSel.addEventListener('change', () => {
          const isN = origSel.value === '__new__';
          origNew.style.display = isN ? '' : 'none';
          if (isN) setTimeout(() => origNew.focus(), 20);
        });

        const save = async () => {
          if (!form.reportValidity()) return;
          const saveBtn = $('#expSaveBtn', card);
          saveBtn.disabled = true;
          const fd = new FormData(form);
          let finalCat = String(fd.get('categorySel') || '').trim();
          if (finalCat === '__new__') {
            const res = Store.addCategory(catNew.value);
            finalCat = res.name || 'General';
          } else {
            finalCat = Store.addCategory(finalCat).name || 'General';
          }
          let finalOrig = String(fd.get('originSel') || '').trim();
          if (finalOrig === '__new__') finalOrig = origNew.value.trim();

          let savedAtt = attRef;
          let savedAttName = attName;
          let savedAttMime = attMime;
          if (newAttFile) {
            savedAtt = await PhotoStore.saveAttachment(newAttFile.dataUrl, {
              customId: 'fac_' + e.id,
              folder: 'data/facturas',
              ext: newAttFile.ext,
            });
            savedAttName = newAttFile.name;
            savedAttMime = newAttFile.mime;
          }

          const remRaw = String(fd.get('remaining') || '').trim();
          const agRaw = String(fd.get('totalAgreed') || '').trim();
          const data = {
            date: String(fd.get('date') || localISO()),
            origin: finalOrig,
            category: finalCat,
            concept: String(fd.get('concept') || '').trim(),
            amount: num(fd.get('amount'), 0),
            totalAgreed: agRaw === '' ? null : num(agRaw, null),
            status: String(fd.get('status') || 'Pagado').trim(),
            invoice: String(fd.get('invoice') || '').trim(),
            remaining: remRaw === '' ? null : num(remRaw, null),
            attachment: savedAtt,
            attachmentName: savedAttName,
            attachmentMime: savedAttMime,
            notes: String(fd.get('notes') || '').trim(),
          };
          if (isNew) { S().expenses.unshift(Object.assign(e, data)); toast(`Gasto añadido en «<b>${esc(finalCat)}</b>»`, 'success'); }
          else { Object.assign(item, data); toast('Gasto actualizado', 'success'); }
          Store.save(); Modal.close(); render();
        };
        $('#expSaveBtn', card).addEventListener('click', save);
        form.addEventListener('submit', (ev) => { ev.preventDefault(); save(); });
      },
    });
  }

  /* ---------- Importación desde Excel (.xlsx / .xls / .csv / pegar) ---------- */
  function normHeader(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  }
  function matchCol(h) {
    const k = normHeader(h);
    if (!k) return null;
    if (/^(fecha|date|dia)$/.test(k) || k.includes('fecha')) return 'date';
    if (k.includes('disposicion') || k.includes('origen') || k.includes('cuenta') || k.includes('pago') || k.includes('banco')) return 'origin';
    if (k.includes('categoria') || k.includes('partida') || k.includes('gremio')) return 'category';
    if (k.includes('proveedor') || k.includes('concepto') || k.includes('descripcion') || k.includes('detalle')) return 'concept';
    if (k.includes('importe') || k.includes('cantidad') || k.includes('coste') || k.includes('precio') || k.includes('total') || k.includes('monto')) return 'amount';
    if (k.includes('estado') || k.includes('situacion') || k.includes('status')) return 'status';
    if (k.includes('factura') || k.includes('justificante') || k.includes('recibo') || k.includes('documento')) return 'invoice';
    if (k.includes('restante') || k.includes('saldo') || k.includes('pendiente')) return 'remaining';
    return null;
  }
  function parseExcelDate(v) {
    if (v === null || v === undefined || v === '') return '';
    if (v instanceof Date && !isNaN(v)) return localISO(v);
    if (typeof v === 'number' && v > 20000 && v < 80000) return localISO(new Date(Math.round((v - 25569) * 86400 * 1000)));
    const s = String(v).trim();
    if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
    const m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})$/);
    if (m) {
      let y = +m[3]; if (y < 100) y += 2000;
      return `${String(y).padStart(4, '0')}-${String(+m[2]).padStart(2, '0')}-${String(+m[1]).padStart(2, '0')}`;
    }
    return s;
  }
  function parseDelimited(text) {
    const lines = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n').filter((l) => l.trim() !== '');
    if (!lines.length) return [];
    const first = lines[0];
    const delim = first.includes('\t') ? '\t' : (first.split(';').length >= first.split(',').length ? ';' : ',');
    return lines.map((line) => {
      const cells = []; let cur = '', inQ = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') { if (inQ && line[i + 1] === '"') { cur += '"'; i++; } else inQ = !inQ; }
        else if (ch === delim && !inQ) { cells.push(cur.trim()); cur = ''; }
        else cur += ch;
      }
      cells.push(cur.trim());
      return cells;
    });
  }
  function rowsToExpenses(rows) {
    if (!rows || !rows.length) return [];
    let headerIdx = -1, map = null;
    for (let i = 0; i < Math.min(5, rows.length); i++) {
      const cols = rows[i].map(matchCol);
      if (cols.filter(Boolean).length >= 3) { headerIdx = i; map = cols; break; }
    }
    const cols = map || ['date', 'origin', 'category', 'concept', 'amount', 'status', 'invoice', 'remaining'];
    const out = [];
    for (let i = headerIdx >= 0 ? headerIdx + 1 : 0; i < rows.length; i++) {
      const r = rows[i];
      if (!r || !r.some((c) => String(c ?? '').trim() !== '')) continue;
      const item = blankExpense(); item.date = ''; item.status = 'Pagado';
      let hasData = false;
      cols.forEach((field, idx) => {
        if (!field || idx >= r.length) return;
        const val = r[idx];
        if (val === undefined || val === null || String(val).trim() === '') return;
        hasData = true;
        if (field === 'date') item.date = parseExcelDate(val);
        else if (field === 'amount') item.amount = num(val, 0);
        else if (field === 'remaining') item.remaining = num(val, null);
        else item[field] = String(val).trim();
      });
      if (/^total\b/i.test(item.concept) || /^total\b/i.test(item.origin) || /^total\b/i.test(item.category)) continue;
      if (!hasData || (!item.concept && !item.amount && !item.category)) continue;
      if (!item.category) item.category = 'General';
      out.push(item);
    }
    return out;
  }

  function openImportModal() {
    let parsed = [];
    Modal.open({
      title: 'Importar gastos desde Excel',
      wide: true,
      body: `
        <div class="callout" style="margin-bottom:14px">${icon('table', 18)}
          <div>Columnas esperadas: <b>${HEADERS.join(' · ')}</b>.<br>
          Si tu archivo Excel tiene varias pestañas (p. ej. <i>Registro de Gastos</i>), podrás elegir qué hoja importar. También puedes pegar celdas directamente.</div>
        </div>
        <div class="imp-drop">
          <input type="file" id="impFile" accept=".xlsx,.xls,.csv,.tsv,.txt" hidden>
          <button class="btn" id="impPick">${icon('upload', 16)} Seleccionar archivo Excel / CSV</button>
          <select id="impSheet" style="display:none;width:auto"></select>
          <span class="muted small" id="impFileName">O pega directamente tus celdas de Excel abajo:</span>
        </div>
        <textarea id="impPaste" rows="5" placeholder="Pega aquí (Ctrl+V) las filas copiadas desde Excel o Google Sheets…" style="margin-top:10px"></textarea>
        <div id="impPreview" class="imp-preview"></div>
        <div class="imp-opts">
          <label class="chk"><input type="radio" name="impMode" value="append" checked> Añadir a los gastos actuales</label>
          <label class="chk"><input type="radio" name="impMode" value="replace"> Reemplazar todos los gastos</label>
        </div>`,
      foot: `<button class="btn" data-modal-close>Cancelar</button><button class="btn primary" id="impConfirm" disabled>${icon('check', 16)} Importar 0 gastos</button>`,
      onOpen(card) {
        const fileInp = $('#impFile', card), sheetSel = $('#impSheet', card), paste = $('#impPaste', card);
        const preview = $('#impPreview', card), confirmBtn = $('#impConfirm', card), fileName = $('#impFileName', card);
        let workbook = null;

        const updatePreview = (items) => {
          parsed = items;
          confirmBtn.disabled = !items.length;
          confirmBtn.innerHTML = `${icon('check', 16)} Importar ${items.length} gasto${items.length === 1 ? '' : 's'}`;
          if (!items.length) { preview.innerHTML = ''; return; }
          const sum = items.reduce((a, x) => a + num(x.amount), 0);
          preview.innerHTML = `<div class="imp-sum">Detectados <b>${items.length}</b> gastos · Suma de importes: <b>${fmtMoney2(sum)}</b></div>
            <div class="imp-mini-wrap"><table class="exp-table mini">
              <thead><tr><th>Fecha</th><th>Origen</th><th>Categoría</th><th>Proveedor / Concepto</th><th class="num">Importe</th><th>Estado</th><th>Factura</th><th class="num">Restante</th></tr></thead>
              <tbody>${items.slice(0, 6).map((x) => `<tr><td>${esc(x.date)}</td><td>${esc(x.origin)}</td><td>${esc(x.category)}</td><td>${esc(x.concept)}</td><td class="num">${fmtMoney2(x.amount)}</td><td>${esc(x.status)}</td><td>${esc(x.invoice)}</td><td class="num">${x.remaining !== null ? fmtMoney2(x.remaining) : 'auto'}</td></tr>`).join('')}</tbody>
            </table>${items.length > 6 ? `<div class="muted small" style="padding:6px 10px">…y ${items.length - 6} filas más.</div>` : ''}</div>`;
        };
        const readSheet = (name) => {
          if (!workbook || !window.XLSX) return;
          const rows = XLSX.utils.sheet_to_json(workbook.Sheets[name], { header: 1, raw: true, defval: '' });
          updatePreview(rowsToExpenses(rows));
        };

        $('#impPick', card).addEventListener('click', () => fileInp.click());
        sheetSel.addEventListener('change', () => readSheet(sheetSel.value));
        fileInp.addEventListener('change', () => {
          const f = fileInp.files[0]; if (!f) return;
          fileName.textContent = f.name;
          if (/\.(xlsx|xls)$/i.test(f.name)) {
            if (!window.XLSX) { toast('Lector .xlsx no disponible sin conexión. Guarda como .csv o pega las celdas.', 'warn'); return; }
            const fr = new FileReader();
            fr.onload = (ev) => {
              try {
                workbook = XLSX.read(new Uint8Array(ev.target.result), { type: 'array', cellDates: true });
                const pref = workbook.SheetNames.find((n) => /gasto|registro|factura/i.test(n)) || workbook.SheetNames[0];
                if (workbook.SheetNames.length > 1) {
                  sheetSel.innerHTML = workbook.SheetNames.map((n) => `<option value="${esc(n)}" ${n === pref ? 'selected' : ''}>Hoja: ${esc(n)}</option>`).join('');
                  sheetSel.style.display = '';
                } else sheetSel.style.display = 'none';
                readSheet(pref);
              } catch (err) { toast('Error al leer Excel: ' + esc(err.message), 'error'); }
            };
            fr.readAsArrayBuffer(f);
          } else {
            sheetSel.style.display = 'none';
            const fr = new FileReader();
            fr.onload = (ev) => updatePreview(rowsToExpenses(parseDelimited(String(ev.target.result || ''))));
            fr.readAsText(f);
          }
        });

        paste.addEventListener('input', debounce(() => {
          const txt = paste.value.trim();
          if (!txt) { updatePreview([]); return; }
          updatePreview(rowsToExpenses(parseDelimited(txt)));
        }, 180));

        confirmBtn.addEventListener('click', () => {
          if (!parsed.length) return;
          const mode = card.querySelector('input[name="impMode"]:checked').value;
          if (mode === 'replace' && S().expenses.length && !confirm(`Se reemplazarán los ${S().expenses.length} gastos actuales por los ${parsed.length} importados. ¿Continuar?`)) return;
          parsed.forEach((x) => {
            const res = Store.addCategory(x.category || 'General');
            x.category = res.name || 'General';
          });
          if (mode === 'replace') S().expenses = parsed;
          else S().expenses = [...parsed, ...S().expenses];
          Store.save(); Modal.close(); render();
          toast(`Importados ${parsed.length} gastos y registradas todas sus partidas`, 'success');
        });
      },
    });
  }

  function exportExcel() {
    const all = S().expenses || [];
    const data = [HEADERS, ...all.map((e) => {
      const m = expenseMetrics(e);
      return [
        e.date || '', e.origin || '', e.category || '', e.concept || '',
        m.paid, e.status || '', e.invoice || (e.attachmentName ? `[Adjunto: ${e.attachmentName}]` : ''),
        m.pending > 0 ? m.pending : '',
      ];
    })];
    if (window.XLSX) {
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(data), 'Registro de Gastos');
      const c = computeLoan();
      const dispData = [
        ['Disposición', 'Fecha', 'Hito', 'Importe Dispuesto', 'Saldo Acumulado', 'Cuota Carencia', 'Total Gastado', 'Saldo Restante'],
        ...c.rows.map((r) => [r.d.name, r.d.date, r.d.milestone, r.amt, r.acc, r.cuotaCar, r.spent, r.restante]),
      ];
      XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(dispData), 'Control Hipoteca');
      XLSX.writeFile(wb, `mi-reforma-gastos-${localISO()}.xlsx`);
      toast('Exportado a Excel (.xlsx) con 2 hojas', 'success');
      return;
    }
    const q = (v) => '"' + String(v ?? '').replace(/"/g, '""').replace(/\r?\n/g, ' ') + '"';
    const csv = '\ufeff' + data.map((r) => r.map((v) => typeof v === 'number' ? String(v).replace('.', ',') : v).map(q).join(';')).join('\r\n');
    download(`mi-reforma-gastos-${localISO()}.csv`, csv, 'text/csv;charset=utf-8');
    toast('Gastos exportados a CSV', 'success');
  }

  function focusExpense(id, action = 'highlight') {
    const item = (S().expenses || []).find((x) => x.id === id);
    ui.tab = 'registro';
    ui.q = '';
    ui.cat = '';
    ui.origin = '';
    ui.status = '';
    if (location.hash !== '#gastos') location.hash = '#gastos';
    render();
    setTimeout(() => {
      if (!item) return;
      if (action === 'attachment' && item.attachment) openExpenseAttachment(item);
      else if (action === 'pay' && expenseMetrics(item).pending > 0) openPayPendingModal(item);
      else if (action === 'edit') openForm(item);
    }, 60);
  }

  function filterByCategory(catName) {
    ui.tab = 'registro';
    ui.cat = catName || '';
    ui.origin = '';
    ui.q = '';
    if (location.hash !== '#gastos') location.hash = '#gastos';
    render();
  }

  return {
    init, show: render, render, totals, expenseMetrics, computeLoan,
    openForm, openCategoriesModal, openExpenseAttachment, openPayPendingModal,
    focusExpense, filterByCategory,
  };
})();
