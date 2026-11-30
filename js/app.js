'use strict';
/* =========================================================
   Aplicación: arranque, navegación, tema y estado de sincronización
   ========================================================= */
const App = {
  current: null,
  deferredInstallPrompt: null,
  views: { resumen: () => Dashboard, tareas: () => Tasks, gastos: () => Expenses, plano: () => Plan, obra: () => Obra, ajustes: () => Settings },

  init() {
    Store.load();
    this.applyTheme();
    this.initPWA();
    $('#logoIcon').innerHTML = icon('home', 22);
    const mbLogo = $('#mbLogoIcon'); if (mbLogo) mbLogo.innerHTML = icon('home', 16);
    const mbSet = $('#mbSettings'); if (mbSet) mbSet.innerHTML = icon('settings', 19);
    const mbSrch = $('#mbSearch'); if (mbSrch) mbSrch.innerHTML = icon('search', 18);
    $$('[data-ic]').forEach((el) => { el.outerHTML = icon(el.dataset.ic, 20); });
    Tasks.init(); Expenses.init(); Plan.init(); Obra.init(); Dashboard.init(); Settings.init();

    const openSearch = () => this.openGlobalSearch();
    $('#sidebarSearchBtn')?.addEventListener('click', openSearch);
    $('#mbSearch')?.addEventListener('click', openSearch);
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        openSearch();
      }
    });

    const onSyncClick = () => {
      if (GitHubSync.isConfigured()) GitHubSync.push({ silent: false });
      else location.hash = '#ajustes';
    };
    $('#saveInd').addEventListener('click', onSyncClick);
    $('#mbSync').addEventListener('click', onSyncClick);

    window.addEventListener('hashchange', () => this.route());
    Store.on((fromRemote) => {
      this.updateChrome();
      if (fromRemote && this.current && this.views[this.current]) {
        this.applyTheme();
        this.views[this.current]().show();
      }
    });
    GitHubSync.on(() => this.updateSyncUI());
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => this.applyTheme());
    this.route();
    this.updateChrome();
    this.updateSyncUI();

    // Sincronización inicial prioritaria al abrir la app (bloquea cualquier auto-push hasta comprobar GitHub)
    GitHubSync.pull({ silent: true, isInitial: true });
  },

  initPWA() {
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      this.deferredInstallPrompt = e;
      if (this.current === 'ajustes') Settings.show();
    });
    window.addEventListener('appinstalled', () => {
      this.deferredInstallPrompt = null;
      toast('Mi Reforma instalada como aplicación a pantalla completa', 'success');
      if (this.current === 'ajustes') Settings.show();
    });
    window.addEventListener('offline', () => {
      this.updateSyncUI();
      toast('Modo sin cobertura activo: tus cambios se guardan en local y se subirán al volver la red', 'info');
    });
    window.addEventListener('online', () => {
      this.updateSyncUI();
    });
  },

  async installPWA() {
    if (this.deferredInstallPrompt) {
      this.deferredInstallPrompt.prompt();
      await this.deferredInstallPrompt.userChoice.catch(() => {});
      this.deferredInstallPrompt = null;
      if (this.current === 'ajustes') Settings.show();
      return;
    }
    Modal.open({
      title: 'Instalar Mi Reforma a pantalla completa',
      body: `<div class="callout" style="margin-bottom:10px">${icon('smartphone', 18)}
        <div><b>En iPad y iPhone (Safari):</b><br>1. Toca el botón <b>Compartir</b> (cuadrado con flecha hacia arriba en la barra de Safari).<br>2. Elige <b>«Añadir a pantalla de inicio»</b>.<br>3. Ábrela desde el icono naranja: ganarás toda la pantalla sin barras de navegador y funcionará <b>incluso sin cobertura en el garaje u obra</b>.</div>
      </div>
      <p class="muted small" style="margin:0">En ordenador (Chrome / Edge): pulsa el icono de instalar en la derecha de la barra de direcciones.</p>`,
      foot: `<button class="btn primary" data-modal-close>Entendido</button>`,
    });
  },

  route() {
    let v = location.hash.replace('#', '') || 'resumen';
    if (!this.views[v]) v = 'resumen';
    this.current = v;
    $$('.view').forEach((s) => s.classList.toggle('active', s.id === 'view-' + v));
    $$('#mainNav a').forEach((a) => a.classList.toggle('active', a.dataset.view === v));
    document.body.dataset.view = v;
    this.views[v]().show();
    window.scrollTo(0, 0);
    const mn = $('.main'); if (mn) mn.scrollTop = 0;
  },

  openTask(id) {
    if (this.current !== 'tareas') location.hash = '#tareas';
    setTimeout(() => Tasks.open(id), 40);
  },

  openGlobalSearch(initialQuery = '') {
    Modal.open({
      title: 'Buscador global de la obra',
      wide: true,
      body: `
        <div class="gsearch-box">
          ${icon('search', 18)}
          <input id="gsInput" value="${esc(initialQuery)}" placeholder="Busca facturas, proveedores, gastos, PDF, tareas, materiales, gremios o estancias…" autocomplete="off">
        </div>
        <div id="gsResults" class="gsearch-results"></div>`,
      foot: `<span class="muted small" style="margin-right:auto">Atajo rápido: <b>Ctrl + K</b></span><button class="btn primary" data-modal-close>Cerrar</button>`,
      onOpen(card) {
        const inp = $('#gsInput', card);
        const host = $('#gsResults', card);
        const norm = (v) => String(v || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

        const renderHits = () => {
          const s = Store.state;
          const qRaw = inp.value.trim();
          const q = norm(qRaw);
          const matchAny = (arr) => arr.some((x) => norm(x).includes(q));

          const sections = [];

          // 1. Gastos y Facturas (PDF / Foto)
          const expHits = (s.expenses || []).filter((e) => {
            if (!q) return !!(e.attachment || Expenses.expenseMetrics(e).pending > 0);
            return matchAny([e.concept, e.category, e.origin, e.invoice, e.attachmentName, e.notes, e.date, e.status]);
          }).slice(0, q ? 12 : 5);
          if (expHits.length) {
            sections.push(`<div class="gs-sec">
              <div class="gs-sec-title">${icon('receipt', 14)} <span>${q ? 'Gastos y Facturas' : 'Facturas adjuntas y pagos pendientes'} (${expHits.length})</span></div>
              ${expHits.map((e) => {
                const m = Expenses.expenseMetrics(e);
                const isP = e.attachment && PhotoStore.isPdfRef(e.attachment, e.attachmentMime);
                return `<div class="gs-item" data-gs="expense" data-id="${esc(e.id)}">
                  <div class="gs-main">
                    <b>${esc(e.concept || e.category || 'Gasto')}</b>
                    <small><span class="tagc" style="--c:${catColor(e.category)}">${esc(e.category || 'General')}</span> ${e.origin ? '· ' + esc(e.origin) + ' ' : ''}${e.invoice ? '· Factura ' + esc(e.invoice) + ' ' : ''}· ${esc(fmtDate(e.date) || '')}</small>
                  </div>
                  <div class="gs-right">
                    ${e.attachment ? `<button type="button" class="att-chip ${isP ? 'pdf' : 'img'}" data-gs-att="${esc(e.id)}">${icon(isP ? 'pdf' : 'image', 13)}<span>Ver ${isP ? 'PDF' : 'Foto'}</span></button>` : ''}
                    <div class="gs-amt"><b>${fmtMoney2(m.paid)}</b>${m.pending > 0 ? `<small class="warn-txt">+${fmtMoney2(m.pending)} pend.</small>` : ''}</div>
                  </div>
                </div>`;
              }).join('')}
            </div>`);
          }

          // 2. Tareas
          const taskHits = (s.tasks || []).filter((t) => {
            if (!q) return t.status !== 'hecho' && (t.priority === 'urgente' || t.priority === 'alta');
            return matchAny([t.title, t.category, t.zone, t.provider, t.desc, ...(t.tags || []), ...(t.subtasks || []).map((x) => x.text)]);
          }).slice(0, q ? 8 : 4);
          if (taskHits.length) {
            sections.push(`<div class="gs-sec">
              <div class="gs-sec-title">${icon('tasks', 14)} <span>${q ? 'Tareas' : 'Tareas prioritarias'} (${taskHits.length})</span></div>
              ${taskHits.map((t) => `<button type="button" class="gs-item" data-gs="task" data-id="${esc(t.id)}">
                <div class="gs-main">
                  <b>${esc(t.title)}</b>
                  <small><span class="tagc" style="--c:${catColor(t.category)}">${esc(t.category)}</span> ${t.zone ? '· ' + esc(t.zone) + ' ' : ''}${t.due ? '· ' + relDue(t.due) : ''}</small>
                </div>
                <span class="pill" style="--c:${Tasks.statusOf(t.status).color}">${esc(Tasks.statusOf(t.status).label)}</span>
              </button>`).join('')}
            </div>`);
          }

          if (q) {
            // 3. Materiales
            const matHits = (s.materials || []).filter((m) => matchAny([m.name, m.zone, m.store, m.ref, m.status, m.notes])).slice(0, 6);
            if (matHits.length) {
              sections.push(`<div class="gs-sec">
                <div class="gs-sec-title">${icon('box', 14)} <span>Materiales (${matHits.length})</span></div>
                ${matHits.map((m) => `<button type="button" class="gs-item" data-gs="mat" data-q="${esc(m.name)}">
                  <div class="gs-main"><b>${esc(m.name)}</b><small>${esc(m.zone || 'Sin zona')}${m.store ? ' · ' + esc(m.store) : ''}${m.ref ? ' · ' + esc(m.ref) : ''}</small></div>
                  <div class="gs-right"><b>${fmtMoney2(num(m.qty) * num(m.unitPrice))}</b></div>
                </button>`).join('')}
              </div>`);
            }

            // 4. Presupuestos y Contactos
            const quoteHits = (s.quotes || []).filter((x) => matchAny([x.provider, x.category, x.includes, x.excludes, x.status])).slice(0, 5);
            const contactHits = (s.contacts || []).filter((c) => matchAny([c.name, c.role, c.phone, c.email, c.notes])).slice(0, 5);
            if (quoteHits.length || contactHits.length) {
              sections.push(`<div class="gs-sec">
                <div class="gs-sec-title">${icon('phone', 14)} <span>Presupuestos y Gremios (${quoteHits.length + contactHits.length})</span></div>
                ${quoteHits.map((x) => `<button type="button" class="gs-item" data-gs="quote">
                  <div class="gs-main"><b>Presupuesto · ${esc(x.provider)}</b><small>${esc(x.category)} · ${esc(x.status || 'En estudio')}</small></div>
                  <b>${fmtMoney2(x.amount)}</b>
                </button>`).join('')}
                ${contactHits.map((c) => `<button type="button" class="gs-item" data-gs="contact" data-q="${esc(c.name)}">
                  <div class="gs-main"><b>${esc(c.name)}</b><small>${esc(c.role || 'Gremio')}${c.phone ? ' · ' + esc(c.phone) : ''}</small></div>
                  <span class="muted small">Contacto</span>
                </button>`).join('')}
              </div>`);
            }

            // 5. Diario de obra y Planos / Estancias
            const diaryHits = (s.diary || []).filter((d) => matchAny([d.title, d.zone, d.phase, d.notes, d.date])).slice(0, 5);
            const planHits = [];
            (s.plans || []).forEach((p) => {
              if (matchAny([p.name, p.level])) planHits.push({ planId: p.id, title: p.name, sub: `Planta completa · ${(p.elements || []).length} elementos` });
              (p.elements || []).forEach((el) => {
                if (el.type === 'room' && matchAny([el.name, el.floor, el.note])) planHits.push({ planId: p.id, title: el.name || 'Estancia', sub: `Estancia en ${p.name}` });
                else if (el.type === 'pin' && matchAny([el.label, el.note])) planHits.push({ planId: p.id, title: el.label || 'Chincheta', sub: `Anotación en ${p.name}` });
              });
            });
            if (diaryHits.length || planHits.length) {
              sections.push(`<div class="gs-sec">
                <div class="gs-sec-title">${icon('plan', 14)} <span>Planos y Diario de obra (${diaryHits.length + Math.min(6, planHits.length)})</span></div>
                ${diaryHits.map((d) => `<button type="button" class="gs-item" data-gs="diary" data-id="${esc(d.id)}">
                  <div class="gs-main"><b>${esc(d.title || 'Entrada de diario')}</b><small>${fmtDate(d.date, true)}${d.zone ? ' · ' + esc(d.zone) : ''}</small></div>
                  <span class="muted small">${d.photo ? 'Con foto' : 'Nota'}</span>
                </button>`).join('')}
                ${planHits.slice(0, 6).map((ph) => `<button type="button" class="gs-item" data-gs="plan" data-pid="${esc(ph.planId)}">
                  <div class="gs-main"><b>${esc(ph.title)}</b><small>${esc(ph.sub)}</small></div>
                  <span class="muted small">Abrir plano</span>
                </button>`).join('')}
              </div>`);
            }
          }

          host.innerHTML = sections.length
            ? sections.join('')
            : `<div class="empty" style="padding:28px 12px">${icon('search', 34)}<h3>Sin coincidencias para «${esc(qRaw)}»</h3><p>Prueba por proveedor, partida, importe, nº de factura, material o estancia.</p></div>`;
        };

        renderHits();
        setTimeout(() => { inp.focus(); inp.select(); }, 25);
        inp.addEventListener('input', renderHits);

        host.addEventListener('click', (ev) => {
          const attBtn = ev.target.closest('[data-gs-att]');
          if (attBtn) {
            ev.stopPropagation();
            const expItem = (Store.state.expenses || []).find((x) => x.id === attBtn.dataset.gsAtt);
            Modal.close();
            if (expItem) setTimeout(() => Expenses.openExpenseAttachment(expItem), 40);
            return;
          }
          const row = ev.target.closest('[data-gs]');
          if (!row) return;
          const kind = row.dataset.gs;
          const id = row.dataset.id;
          Modal.close();
          if (kind === 'expense') Expenses.focusExpense(id, 'edit');
          else if (kind === 'task') App.openTask(id);
          else if (kind === 'mat') Obra.openTab('materials', row.dataset.q || '');
          else if (kind === 'quote') Obra.openTab('quotes', '');
          else if (kind === 'contact') Obra.openTab('contacts', row.dataset.q || '');
          else if (kind === 'diary') setTimeout(() => Obra.viewDiaryItem(id), 40);
          else if (kind === 'plan') {
            Store.state.activePlan = row.dataset.pid;
            Store.save();
            location.hash = '#plano';
            setTimeout(() => Plan.switchPlan && Plan.switchPlan(row.dataset.pid), 40);
          }
        });
      },
    });
  },

  applyTheme() {
    const t = Store.state.settings.theme;
    const dark = t === 'dark' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  },

  updateSyncUI() {
    const desk = $('#saveInd'), mob = $('#mbSync');
    const st = GitHubSync.status;
    const cfg = GitHubSync.isConfigured();
    const hm = (ts) => new Date(ts).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
    let txt = '', shortTxt = '', cls = '';
    if (cfg) {
      if (st === 'syncing') { txt = `${icon('sync', 13, 'spin')} Guardando en GitHub…`; shortTxt = `${icon('sync', 14, 'spin')} Guardando…`; cls = 'syncing'; }
      else if (st === 'error') { txt = `${icon('cloudOff', 13)} Error GitHub · Reintentar`; shortTxt = `${icon('cloudOff', 14)} Reintentar`; cls = 'error'; }
      else if (st === 'offline') { txt = `${icon('cloudOff', 13)} Sin conexión (local)`; shortTxt = `${icon('cloudOff', 14)} Offline`; cls = 'warn'; }
      else if (GitHubSync.lastSync) { txt = `${icon('cloudOk', 13)} GitHub ${hm(GitHubSync.lastSync)}`; shortTxt = `${icon('cloudOk', 14)} ${hm(GitHubSync.lastSync)}`; cls = 'ok'; }
      else { txt = `${icon('cloud', 13)} GitHub listo`; shortTxt = `${icon('cloud', 14)} GitHub`; cls = 'ok'; }
    } else {
      const t = Store.savedAt ? hm(Store.savedAt) : '';
      txt = `${icon('check', 13)} Local${t ? ' ' + t : ''} · Conectar GitHub`;
      shortTxt = `${icon('cloud', 14)} Conectar GitHub`;
    }
    if (desk) { desk.innerHTML = txt; desk.className = 'save-ind ' + cls; }
    if (mob) { mob.innerHTML = shortTxt; mob.className = 'mb-sync ' + cls; }
  },

  updateChrome() {
    const s = Store.state;
    const pending = s.tasks.filter((t) => t.status !== 'hecho').length;
    const pct = s.tasks.length ? Math.round((s.tasks.filter((t) => t.status === 'hecho').length / s.tasks.length) * 100) : 0;
    const name = s.project.name || 'Mi Reforma';
    $('#brandName').textContent = name;
    const mbt = $('#mbTitle'); if (mbt) mbt.textContent = name;
    document.title = name + ' · Gestor de obra';
    const nb = $('#navBadge'); nb.textContent = pending || ''; nb.style.display = pending ? '' : 'none';
    $('#sfPct').textContent = pct + '%';
    $('#sfBar').style.width = pct + '%';
    this.updateSyncUI();
  },
};

window.addEventListener('error', (e) => { console.error(e.error || e.message); toast('Error: ' + esc(e.message), 'error'); });
document.addEventListener('DOMContentLoaded', () => App.init());
