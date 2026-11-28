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
    $$('[data-ic]').forEach((el) => { el.outerHTML = icon(el.dataset.ic, 20); });
    Tasks.init(); Expenses.init(); Plan.init(); Obra.init(); Dashboard.init(); Settings.init();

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
