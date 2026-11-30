'use strict';
/* =========================================================
   Resumen (dashboard) y Ajustes (incluye sincronización GitHub)
   ========================================================= */
const Dashboard = (() => {
  let root;
  function init() {
    root = $('#view-resumen');
    root.addEventListener('click', (e) => {
      const qa = e.target.closest('[data-qa]');
      if (qa) {
        const act = qa.dataset.qa;
        if (act === 'newExpense') Expenses.openForm(null);
        else if (act === 'newPhoto') Obra.openDiaryModal(null);
        else if (act === 'newTask') {
          const t = Tasks.create();
          App.openTask(t.id);
        } else if (act === 'walk3d') {
          location.hash = '#plano';
          setTimeout(() => $('[data-pa="walk3d"]')?.click(), 70);
        } else if (act === 'search') {
          App.openGlobalSearch('');
        } else if (act === 'partidas') {
          Expenses.openCategoriesModal();
        } else if (act === 'materials') {
          Obra.openTab('materials', '');
        } else if (act === 'diary') {
          Obra.openTab('diary', '');
        } else if (act === 'contacts') {
          Obra.openTab('contacts', '');
        }
        return;
      }
      const payBtn = e.target.closest('[data-pay-exp]');
      if (payBtn) {
        e.stopPropagation();
        const item = (Store.state.expenses || []).find((x) => x.id === payBtn.dataset.payExp);
        if (item) Expenses.openPayPendingModal(item);
        return;
      }
      const attBtn = e.target.closest('[data-view-exp-att]');
      if (attBtn) {
        e.stopPropagation();
        const item = (Store.state.expenses || []).find((x) => x.id === attBtn.dataset.viewExpAtt);
        if (item) Expenses.openExpenseAttachment(item);
        return;
      }
      const diaryBtn = e.target.closest('[data-diary-id]');
      if (diaryBtn) {
        Obra.viewDiaryItem(diaryBtn.dataset.diaryId);
        return;
      }
      const catFilter = e.target.closest('[data-cat-filter]');
      if (catFilter) {
        Expenses.filterByCategory(catFilter.dataset.catFilter);
        return;
      }
      const p = e.target.closest('[data-plan-id]');
      if (p) {
        e.stopPropagation();
        Store.state.activePlan = p.dataset.planId;
        Store.save();
        if (p.dataset.openPlan) location.hash = '#plano';
        else render();
        return;
      }
      const a = e.target.closest('[data-open]'); if (a) { App.openTask(a.dataset.open); return; }
      const g = e.target.closest('[data-go]'); if (g) location.hash = g.dataset.go;
    });
  }

  function ring(p) {
    const r = 42, c = 2 * Math.PI * r;
    return `<svg viewBox="0 0 100 100" class="ring"><circle cx="50" cy="50" r="${r}" class="ring-bg"/><circle cx="50" cy="50" r="${r}" class="ring-fg" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - p)}" transform="rotate(-90 50 50)"/><text x="50" y="50" text-anchor="middle" dominant-baseline="central">${Math.round(p * 100)}%</text></svg>`;
  }

  function render() {
    const s = Store.state, tasks = s.tasks, P = s.project;
    const done = tasks.filter((t) => t.status === 'hecho');
    const open = tasks.filter((t) => t.status !== 'hecho');
    const subT = tasks.reduce((a, t) => a + t.subtasks.length, 0), subD = tasks.reduce((a, t) => a + t.subtasks.filter((x) => x.done).length, 0);
    const prog = tasks.length ? done.length / tasks.length : 0;
    const inProg = tasks.filter((t) => t.status === 'en_curso').length;
    const blocked = tasks.filter((t) => t.status === 'bloqueada').length;
    const overdue = open.filter((t) => t.due && daysUntil(t.due) < 0);
    const week = open.filter((t) => t.due && daysUntil(t.due) >= 0 && daysUntil(t.due) <= 7);
    const upcoming = open.filter((t) => t.due).sort((a, b) => a.due.localeCompare(b.due)).slice(0, 6);

    // Gastos reales + fraccionados + hipoteca autopromotor
    const exp = Expenses.totals();
    const loanCalc = Expenses.computeLoan();
    const useExp = exp.count > 0;
    const real = useExp ? exp.paid : tasks.reduce((a, t) => a + (+t.costReal || 0), 0);
    const pendingPay = useExp ? exp.pending : 0;
    const forecast = useExp ? exp.total : tasks.reduce((a, t) => a + (+t.costReal || +t.costEst || 0), 0);
    const budget = num(P.budget, 0) || num(s.loan?.capital, 0);
    const dEnd = P.end ? daysUntil(P.end) : null;
    const totalDays = P.start && P.end ? Math.max(1, daysUntil(P.end) - daysUntil(P.start)) : null;
    const elapsed = P.start && P.end ? clamp(-daysUntil(P.start) / totalDays, 0, 1) : null;

    // Consolidar avance, presupuesto objetivo y semáforo por partida
    const allCats = Store.allCategories();
    const catsMap = new Map();
    const getCatBucket = (rawName) => {
      const clean = String(rawName || '').trim() || 'General';
      const canon = allCats.find((c) => c.toLowerCase() === clean.toLowerCase()) || clean;
      if (!catsMap.has(canon)) catsMap.set(canon, { n: 0, d: 0, paid: 0, pending: 0, committed: 0, budget: Store.getCategoryBudget(canon), budgetInfo: Store.categoryBudgetInfo(canon) });
      return catsMap.get(canon);
    };
    tasks.forEach((t) => {
      const c = getCatBucket(t.category);
      c.n++;
      if (t.status === 'hecho') c.d++;
      if (!useExp) { c.paid += num(t.costReal, 0); c.committed += num(t.costReal, 0) || num(t.costEst, 0); }
    });
    if (useExp) {
      (s.expenses || []).forEach((e) => {
        const m = Expenses.expenseMetrics(e);
        if (m.cancelled) return;
        const c = getCatBucket(e.category);
        c.paid += m.paid;
        c.pending += m.pending;
        c.committed += m.total;
      });
    }
    allCats.forEach((cat) => {
      if (Store.getCategoryBudget(cat) > 0) getCatBucket(cat);
    });
    const catRows = [...catsMap.entries()].sort((a, b) => (b[1].committed || b[1].budget || b[1].n) - (a[1].committed || a[1].budget || a[1].n));

    const comments = tasks.flatMap((t) => t.comments.map((c) => ({ t, c }))).sort((a, b) => b.c.date - a.c.date).slice(0, 4);
    const recentDocs = (s.expenses || []).filter((e) => e.attachment).slice(0, 4);
    const pendingMats = (s.materials || []).filter((m) => m.status === 'Elegido' || m.status === 'Pedido').slice(0, 5);
    const recentPhotos = [...(s.diary || [])].filter((d) => d.photo).sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.created || 0) - (a.created || 0)).slice(0, 4);
    const quickContacts = (s.contacts || []).filter((c) => String(c.phone || '').trim()).slice(0, 4);

    const pl = s.plans.find((p) => p.id === s.activePlan) || s.plans[0];
    const ps = Plan.stats(pl);
    const elec = Object.entries(ps.syms).filter(([k]) => (Plan.SYMBOLS[k] || {}).group === 'elec').reduce((a, [, n]) => a + n, 0);
    const water = Object.entries(ps.syms).filter(([k]) => (Plan.SYMBOLS[k] || {}).group === 'fonta').reduce((a, [, n]) => a + n, 0);
    const budgetBase = Math.max(budget, forecast, 1);
    const cashShortfall = exp.dispensed > 0 && exp.netAfterPending < -0.01 ? Math.abs(exp.netAfterPending) : 0;

    root.innerHTML = `
      <header class="view-head">
        <div>
          <h1>${esc(P.name || 'Mi reforma')}</h1>
          <p class="sub">${[P.address && `${icon('pin', 14)} ${esc(P.address)}`, P.start && `${icon('calendar', 14)} ${fmtDate(P.start, true)}${P.end ? ' → ' + fmtDate(P.end, true) : ''}`].filter(Boolean).join('<span class="sep">·</span>') || 'Configura los datos de tu obra en <a href="#ajustes">Ajustes</a>'}</p>
        </div>
        <div class="head-actions">
          <button class="btn" data-qa="search" title="Buscar en toda la obra (Ctrl+K)">${icon('search', 16)}<span>Buscar</span></button>
          <button class="btn" data-go="#gastos">${icon('euro', 16)}<span>Gastos</span></button>
          <button class="btn" data-go="#plano">${icon('plan', 16)}<span>Planos</span></button>
          <button class="btn primary" data-go="#tareas">${icon('tasks', 16)}<span>Tareas</span></button>
        </div>
      </header>

      <div class="quick-actions-bar">
        <button type="button" class="qa-pill primary" data-qa="newExpense">${icon('receipt', 16)}<span>+ Gasto / Factura PDF</span></button>
        <button type="button" class="qa-pill" data-qa="newPhoto">${icon('camera', 16)}<span>+ Foto de obra</span></button>
        <button type="button" class="qa-pill" data-qa="newTask">${icon('plus', 16)}<span>+ Nueva tarea</span></button>
        <button type="button" class="qa-pill" data-qa="walk3d">${icon('walk', 16)}<span>Pasear en 3D</span></button>
        <button type="button" class="qa-pill" data-qa="partidas">${icon('tag', 16)}<span>Partidas y objetivos</span></button>
      </div>

      <div class="kpis">
        <div class="card kpi hero">
          ${ring(prog)}
          <div>
            <div class="kpi-lbl">Progreso general</div>
            <div class="kpi-val">${done.length}<small> / ${tasks.length} tareas</small></div>
            <div class="kpi-sub">${subT ? `${subD} de ${subT} subtareas completadas` : 'Añade subtareas para más detalle'}</div>
          </div>
        </div>
        <div class="card kpi" data-go="#tareas"><div class="kpi-ic" style="--c:#3b82f6">${icon('trend', 20)}</div><div><div class="kpi-val">${inProg}</div><div class="kpi-lbl">En curso${blocked ? ` · <span class="danger-txt">${blocked} bloqueada${blocked > 1 ? 's' : ''}</span>` : ''}</div></div></div>
        <div class="card kpi" data-go="#tareas"><div class="kpi-ic" style="--c:#ef4444">${icon('alert', 20)}</div><div><div class="kpi-val">${overdue.length}</div><div class="kpi-lbl">Vencidas</div></div></div>
        <div class="card kpi" data-go="#tareas"><div class="kpi-ic" style="--c:#f59e0b">${icon('clock', 20)}</div><div><div class="kpi-val">${week.length}</div><div class="kpi-lbl">Vencen en 7 días</div></div></div>
        <div class="card kpi"><div class="kpi-ic" style="--c:#10b981">${icon('calendar', 20)}</div><div><div class="kpi-val">${dEnd === null ? '—' : dEnd}</div><div class="kpi-lbl">${dEnd === null ? 'Sin fecha de fin' : dEnd >= 0 ? 'Días para terminar' : 'Días de retraso'}</div>
          ${elapsed !== null ? `<div class="progress sm" title="Tiempo transcurrido"><i style="width:${elapsed * 100}%"></i></div>` : ''}</div></div>
      </div>

      <div class="dash-grid">
        <section class="card dcard budget">
          <header><h3>${icon('euro', 18)} Presupuesto y gastos</h3><a href="#gastos" class="muted small">Ir a Gastos →</a></header>
          <div class="money-row">
            <div><span>Presupuesto</span><b>${budget ? fmtMoney(budget) : '—'}</b></div>
            <div><span>Comprometido</span><b>${fmtMoney(forecast)}</b></div>
            <div><span>Pagado</span><b class="accent-txt">${fmtMoney(real)}</b></div>
            <div><span>${budget ? (budget - forecast >= 0 ? 'Disponible' : 'Desvío') : 'Pendiente'}</span><b class="${budget ? (budget - forecast < 0 ? 'danger-txt' : 'ok-txt') : 'warn-txt'}">${budget ? fmtMoney(Math.abs(budget - forecast)) : fmtMoney(pendingPay)}</b></div>
          </div>
          <div class="stack-bar" title="Pagado / pendiente / presupuesto">
            <i class="sb-real" style="width:${(real / budgetBase) * 100}%"></i>
            <i class="sb-fore" style="width:${(Math.max(0, forecast - real) / budgetBase) * 100}%"></i>
            ${budget ? `<em class="sb-mark" style="left:${Math.min(100, (budget / budgetBase) * 100)}%"></em>` : ''}
          </div>
          <div class="legend">
            <span><i class="lg-real"></i>Pagado (${fmtMoney(real)})</span>
            <span><i class="lg-fore"></i>Pendiente (${fmtMoney(pendingPay)})</span>
            ${exp.docsCount ? `<span>${icon('pdf', 13)} ${exp.docsCount} factura${exp.docsCount === 1 ? '' : 's'} adjunta${exp.docsCount === 1 ? '' : 's'}</span>` : ''}
          </div>
          ${recentDocs.length ? `<div class="dash-docs-strip">
            ${recentDocs.map((e) => {
              const isP = PhotoStore.isPdfRef(e.attachment, e.attachmentMime);
              return `<button type="button" class="att-chip ${isP ? 'pdf' : 'img'}" data-view-exp-att="${esc(e.id)}" title="Ver factura de ${esc(e.concept || e.category)}">${icon(isP ? 'pdf' : 'image', 12)}<span>${esc((e.concept || e.invoice || 'Factura').slice(0, 18))}</span></button>`;
            }).join('')}
          </div>` : ''}
        </section>

        <section class="card dcard">
          <header><h3>${icon('bank', 18)} Liquidez y pagos pendientes</h3><a href="#gastos" class="muted small">Hipoteca →</a></header>
          <div class="money-row" style="margin-bottom:10px">
            <div><span>Dispuesto banco</span><b>${fmtMoney(loanCalc.dispensed)}</b></div>
            <div><span>Liquidez en cuenta</span><b class="${loanCalc.liquidity < 0 ? 'danger-txt' : 'ok-txt'}">${fmtMoney2(loanCalc.liquidity)}</b></div>
            <div><span>Cuota carencia hoy</span><b class="accent-txt">${fmtMoney2(loanCalc.currentCarencia)}<small style="font-weight:500;font-size:11px">/mes</small></b></div>
            <div><span>Pagos pendientes</span><b class="${exp.pending > 0 ? 'warn-txt' : 'ok-txt'}">${fmtMoney2(exp.pending)}</b></div>
          </div>
          ${cashShortfall > 0 ? `<div class="dash-alert warn">${icon('alert', 16)}<span>Los pagos pendientes superan tu liquidez dispuesta actual en <b>${fmtMoney2(cashShortfall)}</b>. Prevé nueva disposición o fondos propios.</span></div>` : ''}
          ${exp.pendingItems.length ? `<div class="pend-mini-list">
            ${exp.pendingItems.slice(0, 4).map(({ e, pending }) => `<div class="pend-mini-row">
              <div class="pmr-info"><b>${esc(e.concept || e.category)}</b><small>${esc(e.category)} · Falta ${fmtMoney2(pending)}</small></div>
              <button type="button" class="btn sm pay-btn" data-pay-exp="${esc(e.id)}">${icon('check', 13)} Liquidar</button>
            </div>`).join('')}
          </div>` : `<p class="muted small" style="margin:6px 0 0">Todos los gastos registrados están liquidados al día.</p>`}
        </section>

        <section class="card dcard plan-card" data-go="#plano">
          <header>
            <h3>${icon('plan', 18)} ${esc(pl.name)}</h3>
            <span class="scope-badge ${pl.scope === 'exterior' ? 'ext' : ''}">${pl.scope === 'exterior' ? 'Exterior' : 'Interior'}</span>
          </header>
          ${s.plans.length > 1 ? `<div class="plan-pills">${s.plans.map((p) => `<button class="plan-pill ${p.id === pl.id ? 'on' : ''}" data-plan-id="${p.id}">${esc(p.name)}</button>`).join('')}</div>` : ''}
          <div class="thumb">${Plan.thumb(pl, 520, 300)}</div>
          <div class="mini-stats">
            <div><b>${fmtNum(ps.area)} m²</b><span>Superficie</span></div>
            <div><b>${ps.rooms.length}</b><span>Zonas</span></div>
            <div><b>${elec}</b><span>Eléctricos</span></div>
            <div><b>${water}</b><span>Agua</span></div>
          </div>
        </section>

        <section class="card dcard span2">
          <header>
            <h3>${icon('layers', 18)} Avance y desviación por partida</h3>
            <button type="button" class="btn sm ghost" data-qa="partidas">${icon('tag', 14)} Fijar objetivos</button>
          </header>
          ${catRows.length ? `<div class="cat-table">
            <div class="ct-head"><span>Partida</span><span>Tareas / Ejecución</span><span>Objetivo</span><span>Comprometido</span></div>
            ${catRows.map(([k, c]) => {
              const pctB = c.budget > 0 ? (c.committed / c.budget) * 100 : (c.n ? (c.d / c.n) * 100 : 0);
              const semCol = c.budget > 0 ? (pctB > 100 ? '#ef4444' : pctB > 85 ? '#f59e0b' : '#10b981') : catColor(k);
              const overAmt = c.budget > 0 && c.committed > c.budget ? c.committed - c.budget : 0;
              return `<div class="ct-row clickable-row" data-cat-filter="${esc(k)}" title="Ver gastos de ${esc(k)}">
                <span class="ct-name"><i style="--c:${catColor(k)}"></i><span>${esc(k)}</span></span>
                <span class="ct-prog">
                  <span class="progress sm"><i style="width:${Math.min(100, pctB)}%;background:${semCol}"></i></span>
                  <small>${c.budget > 0 ? Math.round(pctB) + '%' : `${c.d}/${c.n}`}</small>
                </span>
                <span>${c.budget > 0 ? fmtMoney(c.budget) : '<span class="muted">—</span>'}</span>
                <span>
                  <b class="${overAmt > 0 ? 'danger-txt' : ''}">${c.committed ? fmtMoney(c.committed) : '0 €'}</b>
                  ${c.pending > 0 ? `<small class="warn-txt" style="display:block;font-size:10.5px">${fmtMoney(c.pending)} pend.</small>` : (overAmt > 0 ? `<small class="danger-txt" style="display:block;font-size:10.5px">+${fmtMoney(overAmt)} desvío</small>` : '')}
                </span>
              </div>`;
            }).join('')}
          </div>` : '<p class="muted empty-sm">Sin tareas ni gastos todavía.</p>'}
        </section>

        <section class="card dcard">
          <header><h3>${icon('calendar', 18)} Próximas fechas</h3><a href="#tareas" class="muted small">Tareas →</a></header>
          ${upcoming.length ? `<div class="up-list">${upcoming.map((t) => { const d = daysUntil(t.due); return `
            <button class="up-item" data-open="${t.id}">
              <span class="up-date ${d < 0 ? 'danger' : d <= 3 ? 'warn' : ''}"><b>${new Date(t.due + 'T00:00').getDate()}</b><small>${new Date(t.due + 'T00:00').toLocaleDateString('es-ES', { month: 'short' })}</small></span>
              <span class="up-main"><span class="up-title">${esc(t.title)}</span><span class="up-meta"><i style="--c:${catColor(t.category)}"></i>${esc(t.category)} · ${relDue(t.due)}</span></span>
            </button>`; }).join('')}</div>` : '<p class="muted empty-sm">No hay tareas con fecha límite pendientes.</p>'}
          ${comments.length ? `<div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--border)">
            <div class="muted small" style="font-weight:700;margin-bottom:6px">Últimas notas en tareas</div>
            <div class="act-list">${comments.slice(0, 2).map(({ t, c }) => `
              <button class="act-item" data-open="${t.id}">
                <span class="act-title">${esc(t.title)}</span>
                <span class="act-text">${esc(c.text)}</span>
              </button>`).join('')}</div>
          </div>` : ''}
        </section>

        <section class="card dcard">
          <header><h3>${icon('box', 18)} Pedidos de material</h3><button type="button" class="link-btn small" data-qa="materials">Ver todos →</button></header>
          ${pendingMats.length ? `<div class="up-list">${pendingMats.map((m) => `
            <button type="button" class="up-item" data-qa="materials">
              <span class="up-main">
                <span class="up-title">${esc(m.name)}</span>
                <span class="up-meta">${esc(m.zone || 'General')}${m.store ? ' · ' + esc(m.store) : ''} · ${fmtNum(m.qty, 1)} ${esc(m.unit || 'uds')}</span>
              </span>
              <span class="pill" style="--c:${m.status === 'Pedido' ? '#f59e0b' : '#3b82f6'}">${esc(m.status)}</span>
            </button>`).join('')}</div>` : '<p class="muted empty-sm">No hay materiales pendientes de pedir o recibir.</p>'}
        </section>

        <section class="card dcard">
          <header><h3>${icon('camera', 18)} Últimas fotos de obra</h3><button type="button" class="link-btn small" data-qa="diary">Diario →</button></header>
          ${recentPhotos.length ? `<div class="dash-photo-grid">${recentPhotos.map((d) => `
            <button type="button" class="dash-photo-thumb" data-diary-id="${esc(d.id)}" title="${esc(d.title || d.zone || 'Foto de obra')}">
              <img data-photo-ref="${esc(d.photo)}" src="${d.photo.startsWith('data:') ? d.photo : ''}" alt="" loading="lazy">
              <span>${esc(d.title || d.zone || fmtDate(d.date))}</span>
            </button>`).join('')}</div>`
            : `<div class="empty-sm muted"><p style="margin:0 0 8px">Guarda fotos de rozas y tubos antes de tapar paredes.</p><button type="button" class="btn sm" data-qa="newPhoto">${icon('camera', 14)} Subir primera foto</button></div>`}
        </section>

        <section class="card dcard">
          <header><h3>${icon('phone', 18)} Gremios a un toque</h3><button type="button" class="link-btn small" data-qa="contacts">Contactos →</button></header>
          ${quickContacts.length ? `<div class="dash-contacts">${quickContacts.map((c) => {
            const cleanPhone = String(c.phone || '').replace(/[^\d+]/g, '');
            const waPhone = cleanPhone.replace(/^\+/, '');
            return `<div class="dash-contact-row">
              <div class="dcr-info"><b>${esc(c.name)}</b><small>${esc(c.role || 'Gremio')}</small></div>
              <div class="dcr-btns">
                <a class="icon-btn sm" href="tel:${esc(cleanPhone)}" title="Llamar a ${esc(c.name)}">${icon('phone', 15)}</a>
                <a class="icon-btn sm" href="https://wa.me/${esc(waPhone)}" target="_blank" rel="noopener" title="WhatsApp a ${esc(c.name)}">${icon('message', 15)}</a>
              </div>
            </div>`;
          }).join('')}</div>`
            : `<div class="empty-sm muted"><p style="margin:0 0 8px">Añade teléfonos de tu albañil, electricista o fontanero.</p><button type="button" class="btn sm" data-qa="contacts">${icon('plus', 14)} Añadir gremio</button></div>`}
        </section>
      </div>`;

    PhotoStore.hydrate(root);
  }
  return { init, show: render, render };
})();

const Settings = (() => {
  let root;
  const S = () => Store.state;

  function init() {
    root = $('#view-ajustes');
    root.addEventListener('input', (e) => {
      const gh = e.target.dataset.gh;
      if (gh) {
        GitHubSync.saveCfg({ [gh]: e.target.type === 'checkbox' ? e.target.checked : e.target.value.trim() });
        return;
      }
      const k = e.target.dataset.s; if (!k) return;
      const [a, b] = k.split('.');
      S()[a][b] = e.target.type === 'number' ? Math.max(0, num(e.target.value)) : e.target.value;
      Store.save();
      if (k === 'settings.theme') App.applyTheme();
    });
    root.addEventListener('change', (e) => {
      const t = e.target;
      if (t.dataset.gh === 'auto') { GitHubSync.saveCfg({ auto: t.checked }); return; }
      if (t.dataset.cat !== undefined) {
        const i = +t.dataset.cat, old = S().categories[i], nv = t.value.trim();
        if (!nv) { t.value = old; toast('El nombre no puede estar vacío', 'warn'); return; }
        Store.renameCategory(old, nv);
        render(); return;
      }
      if (t.id === 'importFile' && t.files[0]) {
        const fr = new FileReader();
        fr.onload = () => {
          const d = safeJSON(fr.result);
          if (!d || !Array.isArray(d.tasks) || !Array.isArray(d.plans)) { toast('El archivo no es una copia válida de Mi Reforma', 'error'); return; }
          if (!confirm('Se reemplazarán TODOS los datos actuales por los del archivo. ¿Continuar?')) return;
          Store.replace(d); location.reload();
        };
        fr.readAsText(t.files[0]);
        t.value = '';
      }
      if (t.dataset.s === 'settings.units' || t.dataset.s === 'settings.planTheme') Plan.refresh();
    });
    root.addEventListener('keydown', (e) => { if (e.target.id === 'newCat' && e.key === 'Enter') addCat(); });
    root.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-a]'); if (!b) return;
      switch (b.dataset.a) {
        case 'ghTest': {
          b.disabled = true;
          try {
            const r = await GitHubSync.test();
            toast(`Conectado a <b>${esc(r.fullName)}</b>${r.push ? ' (lectura y escritura OK)' : ' (solo lectura)'}`, r.push ? 'success' : 'warn');
            const pulled = await GitHubSync.pull({ force: true, silent: true });
            if (pulled) {
              toast('Datos descargados automáticamente desde GitHub (evitando sobrescribir con el ejemplo)', 'success');
              render();
            }
          } catch (err) { toast('Error de conexión: ' + esc(err.message), 'error'); }
          b.disabled = false;
          break;
        }
        case 'ghPush': b.disabled = true; await GitHubSync.push({ silent: false }); b.disabled = false; render(); break;
        case 'ghPull': b.disabled = true; await GitHubSync.pull({ force: true, silent: false }); b.disabled = false; render(); break;
        case 'ghHistory': GitHubSync.openHistoryModal(); break;
        case 'addCat': addCat(); break;
        case 'delCat': {
          const cats = Store.allCategories();
          const i = +b.dataset.i, c = cats[i];
          if (cats.length <= 1) { toast('Debe quedar al menos una categoría', 'warn'); return; }
          const nT = S().tasks.filter((t) => t.category === c).length;
          const nE = (S().expenses || []).filter((e) => e.category === c).length;
          const target = cats.find((x, j) => j !== i) || 'General';
          if ((nT || nE) && !confirm(`Hay ${nE} gasto(s) y ${nT} tarea(s) en «${c}». Se moverán a «${target}». ¿Continuar?`)) return;
          Store.deleteCategory(c, target);
          render(); break;
        }
        case 'catUp': { Store.allCategories(); const i = +b.dataset.i; if (i > 0) { const c = S().categories; [c[i - 1], c[i]] = [c[i], c[i - 1]]; Store.save(); render(); } break; }
        case 'export': download(`mi-reforma-copia-${localISO()}.json`, JSON.stringify(S(), null, 2), 'application/json'); toast('Copia de seguridad descargada', 'success'); break;
        case 'import': $('#importFile').click(); break;
        case 'csv': exportCSV(); break;
        case 'pdfReport': Plan.openReportModal(); break;
        case 'installPwa': App.installPWA(); break;
        case 'extPhotos': {
          b.disabled = true;
          const n = await PhotoStore.externalizeInlinePhotos();
          b.disabled = false;
          render();
          toast(n ? `${n} foto(s) movidas a archivos externos en data/fotos/` : 'Todas las fotos ya están fuera de reforma.json', 'success');
          break;
        }
        case 'sample': if (confirm('Se reemplazarán tus datos por el proyecto de ejemplo. ¿Continuar?')) { Store.replace(sampleState()); location.reload(); } break;
        case 'reset': if (confirm('¿Borrar TODOS los datos y empezar un proyecto vacío? Te recomendamos exportar una copia antes.')) { Store.replace(emptyState()); location.reload(); } break;
      }
    });
  }

  function addCat() {
    const i = $('#newCat'); const v = i.value.trim(); if (!v) return;
    const res = Store.addCategory(v);
    if (!res.added) { toast('Esa categoría / partida ya existe', 'warn'); return; }
    render();
    toast(`Partida «<b>${esc(res.name)}</b>» añadida`, 'success');
    setTimeout(() => { const n = $('#newCat'); if (n) n.focus(); }, 0);
  }

  function exportCSV() {
    const cols = ['Título', 'Estado', 'Prioridad', 'Categoría', 'Zona', 'Inicio', 'Fecha límite', 'Coste estimado', 'Coste real', 'Proveedor', 'Subtareas', 'Etiquetas', 'Descripción', 'Comentarios'];
    const q = (v) => '"' + String(v ?? '').replace(/"/g, '""').replace(/\r?\n/g, ' ') + '"';
    const rows = S().tasks.map((t) => [t.title, Tasks.statusOf(t.status).label, Tasks.prioOf(t.priority).label, t.category, t.zone, t.start, t.due,
      String(t.costEst || 0).replace('.', ','), String(t.costReal || 0).replace('.', ','), t.provider,
      `${t.subtasks.filter((s) => s.done).length}/${t.subtasks.length}`, t.tags.join(', '), t.desc, t.comments.map((c) => c.text).join(' | ')].map(q).join(';'));
    download(`mi-reforma-tareas-${localISO()}.csv`, '\ufeff' + [cols.map(q).join(';'), ...rows].join('\r\n'), 'text/csv;charset=utf-8');
    toast('Tareas exportadas a CSV (Excel)', 'success');
  }

  function render() {
    const s = S(), P = s.project, gh = GitHubSync.cfg;
    const raw = localStorage.getItem(Store.KEY) || '';
    const kb = (raw.length * 2) / 1024;
    const ghOk = GitHubSync.isConfigured();
    root.innerHTML = `
      <header class="view-head"><div><h1>Ajustes</h1><p class="sub">Sincronización en GitHub Pages, datos de la obra, categorías y copias de seguridad</p></div></header>
      <div class="settings-grid">
        <section class="card scard span2">
          <h3>${icon('cloud', 18)} Guardado automático en GitHub (para GitHub Pages)</h3>
          <div class="callout">${icon('info', 18)}
            <div>Al configurar tu repositorio y un <b>Fine-grained Personal Access Token</b> (con permiso solo de <i>Contents: Read and write</i> sobre este repo), cada cambio en tareas, gastos o planos se guarda <b>al instante en <code>${esc(gh.path || 'data/reforma.json')}</code></b> y se sincroniza entre tu móvil y tu ordenador. El token solo se guarda en tu navegador, nunca en el repositorio.</div>
          </div>
          <div class="grid2">
            <label class="field"><span>Usuario / Organización de GitHub</span><input data-gh="owner" value="${esc(gh.owner)}" placeholder="Ej. tu-usuario"></label>
            <label class="field"><span>Nombre del repositorio</span><input data-gh="repo" value="${esc(gh.repo)}" placeholder="Ej. mi-reforma"></label>
            <label class="field"><span>Rama</span><input data-gh="branch" value="${esc(gh.branch)}" placeholder="main"></label>
            <label class="field"><span>Archivo de datos en el repo</span><input data-gh="path" value="${esc(gh.path)}" placeholder="data/reforma.json"></label>
            <label class="field span2"><span>Token de GitHub (Fine-grained PAT)</span><input type="password" data-gh="token" value="${esc(gh.token)}" placeholder="github_pat_…" autocomplete="off"></label>
          </div>
          <label class="chk"><input type="checkbox" data-gh="auto" ${gh.auto ? 'checked' : ''}> Guardar automáticamente en GitHub cada vez que edito</label>
          <div class="gh-actions">
            <button class="btn" data-a="ghTest">${icon('check', 16)} Probar conexión</button>
            <button class="btn primary" data-a="ghPush" ${ghOk ? '' : 'disabled'}>${icon('upload', 16)} Guardar ahora en GitHub</button>
            <button class="btn" data-a="ghPull" ${ghOk ? '' : 'disabled'}>${icon('download', 16)} Cargar desde GitHub</button>
            <button class="btn" data-a="ghHistory">${icon('clock', 16)} Historial / Recuperar planos…</button>
          </div>
          ${GitHubSync.lastError ? `<div class="danger-txt small">Último error: ${esc(GitHubSync.lastError)}</div>` : ''}
          <details class="gh-help">
            <summary>${icon('hint', 15)} Cómo crear el token de GitHub en 1 minuto</summary>
            <ol>
              <li>Entra en <b>GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens</b>.</li>
              <li>Pulsa <b>Generate new token</b>, dale un nombre (p. ej. <i>Mi Reforma</i>) y elige una caducidad.</li>
              <li>En <b>Repository access</b> elige <b>Only select repositories</b> y selecciona únicamente el repositorio de tu reforma.</li>
              <li>En <b>Permissions → Repository permissions</b> busca <b>Contents</b> y ponlo en <b>Read and write</b>.</li>
              <li>Genera el token, cópialo y pégalo arriba (tanto en el ordenador como en el móvil).</li>
            </ol>
          </details>
        </section>

        <section class="card scard">
          <h3>${icon('home', 18)} Proyecto</h3>
          <div class="grid2">
            <label class="field span2"><span>Nombre de la obra</span><input data-s="project.name" value="${esc(P.name)}"></label>
            <label class="field span2"><span>Dirección</span><input data-s="project.address" value="${esc(P.address)}" placeholder="Calle, número, piso…"></label>
            <label class="field"><span>Fecha de inicio</span><input type="date" data-s="project.start" value="${P.start}"></label>
            <label class="field"><span>Fecha de fin prevista</span><input type="date" data-s="project.end" value="${P.end}"></label>
            <label class="field span2"><span>Presupuesto total (€)</span><input type="number" min="0" step="100" data-s="project.budget" value="${P.budget || ''}" placeholder="0"></label>
          </div>
        </section>

        <section class="card scard">
          <h3>${icon('sun', 18)} Apariencia y unidades</h3>
          <div class="grid2">
            <label class="field"><span>Tema de la aplicación</span><select data-s="settings.theme">
              <option value="auto" ${s.settings.theme === 'auto' ? 'selected' : ''}>Automático (sistema)</option>
              <option value="light" ${s.settings.theme === 'light' ? 'selected' : ''}>Claro</option>
              <option value="dark" ${s.settings.theme === 'dark' ? 'selected' : ''}>Oscuro</option></select></label>
            <label class="field"><span>Estilo del plano</span><select data-s="settings.planTheme">
              <option value="paper" ${s.settings.planTheme === 'paper' ? 'selected' : ''}>Papel</option>
              <option value="blueprint" ${s.settings.planTheme === 'blueprint' ? 'selected' : ''}>Blueprint</option>
              <option value="dark" ${s.settings.planTheme === 'dark' ? 'selected' : ''}>Oscuro</option></select></label>
            <label class="field span2"><span>Unidades de las cotas</span><select data-s="settings.units">
              <option value="m" ${s.settings.units === 'm' ? 'selected' : ''}>Metros (3,45)</option>
              <option value="cm" ${s.settings.units === 'cm' ? 'selected' : ''}>Centímetros (345)</option>
              <option value="mm" ${s.settings.units === 'mm' ? 'selected' : ''}>Milímetros (3450)</option></select></label>
          </div>
          <p class="muted small">Internamente todo se guarda en centímetros; las unidades solo cambian cómo se muestran las cotas.</p>
        </section>

        <section class="card scard">
          <h3>${icon('tag', 18)} Categorías / partidas</h3>
          <div class="cat-list">${Store.allCategories().map((c, i) => {
            const nT = s.tasks.filter((t) => t.category === c).length;
            const nE = (s.expenses || []).filter((e) => e.category === c).length;
            return `<div class="cat-item"><i style="--c:${catColor(c)}"></i><input data-cat="${i}" value="${esc(c)}"><small class="nowrap">${nE ? `${nE}g` : ''}${nE && nT ? '·' : ''}${nT ? `${nT}t` : (!nE ? '0' : '')}</small>
              <button class="icon-btn sm" data-a="catUp" data-i="${i}" title="Subir" ${i === 0 ? 'disabled' : ''}>${icon('chevron', 15, 'up')}</button>
              <button class="icon-btn sm" data-a="delCat" data-i="${i}" title="Eliminar">${icon('trash', 14)}</button></div>`;
          }).join('')}</div>
          <div class="cat-new"><input class="input" id="newCat" placeholder="Nueva categoría / partida…"><button class="btn sm" data-a="addCat">${icon('plus', 14)} Añadir</button></div>
        </section>

        <section class="card scard">
          <h3>${icon('download', 18)} App Offline, PDF por gremios y copias</h3>
          <div class="btn-col">
            <button class="btn primary" data-a="pdfReport">${icon('file', 16)} Pack de Planos PDF por Gremios…</button>
            <button class="btn" data-a="installPwa">${icon('smartphone', 16)} Instalar App a pantalla completa (Offline)…</button>
            <button class="btn" data-a="extPhotos">${icon('camera', 16)} Mover fotos antiguas fuera de reforma.json</button>
            <button class="btn" data-a="export">${icon('download', 16)} Exportar copia completa (.json)</button>
            <button class="btn" data-a="import">${icon('upload', 16)} Importar copia…</button>
            <button class="btn" data-a="csv">${icon('file', 16)} Exportar tareas a Excel (.csv)</button>
            <input type="file" id="importFile" accept=".json,application/json" hidden>
          </div>
          <div class="storage"><span>Espacio usado</span><div class="progress sm"><i style="width:${Math.min(100, (kb / 5000) * 100)}%"></i></div><small>${fmtNum(kb, 1)} KB de ~5 MB</small></div>
          <div class="danger-zone">
            <button class="btn ghost sm" data-a="sample">${icon('rotate', 14)} Cargar proyecto de ejemplo</button>
            <button class="btn danger sm" data-a="reset">${icon('trash', 14)} Borrar todo</button>
          </div>
        </section>
      </div>`;
  }
  return { init, show: render };
})();
