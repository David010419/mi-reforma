'use strict';
/* =========================================================
   Núcleo: utilidades, iconos, almacenamiento, GitHub Sync y modales
   ========================================================= */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const num = (v, d = 0) => {
  if (typeof v === 'number') return Number.isFinite(v) ? v : d;
  let s = String(v ?? '').trim().replace(/[€$\s]/g, '');
  if (!s) return d;
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^-?\d+,\d+$/.test(s)) s = s.replace(',', '.');
  const n = parseFloat(s);
  return Number.isFinite(n) ? n : d;
};
const clone = (o) => JSON.parse(JSON.stringify(o));
const safeJSON = (s) => { try { return JSON.parse(s); } catch (e) { return null; } };
const r1 = (v) => Math.round(v * 10) / 10;

function localISO(d = new Date()) {
  const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return z.toISOString().slice(0, 10);
}
function addDays(n) { const d = new Date(); d.setDate(d.getDate() + n); return localISO(d); }
function daysUntil(iso) {
  if (!iso) return null;
  const a = new Date(localISO() + 'T00:00');
  const b = new Date(iso + 'T00:00');
  return Math.round((b - a) / 86400000);
}
const fmtMoney = (n, decimals = 0) => new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(n || 0);
const fmtMoney2 = (n) => new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n || 0);
const fmtNum = (n, d = 2) => new Intl.NumberFormat('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d }).format(n || 0);
function fmtDate(iso, long) {
  if (!iso) return '';
  const dt = new Date(iso + 'T00:00');
  if (isNaN(dt)) return iso;
  return dt.toLocaleDateString('es-ES', long ? { day: 'numeric', month: 'long', year: 'numeric' } : { day: 'numeric', month: 'short' });
}
function fmtDateTime(ts) {
  return new Date(ts).toLocaleString('es-ES', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}
function relDue(iso) {
  const d = daysUntil(iso);
  if (d === null) return '';
  if (d === 0) return 'Hoy';
  if (d === 1) return 'Mañana';
  if (d === -1) return 'Ayer';
  if (d < 0) return `Hace ${-d} días`;
  if (d < 7) return `En ${d} días`;
  return fmtDate(iso);
}

function toast(msg, type = 'info') {
  const host = $('#toasts');
  if (!host) return;
  const el = document.createElement('div');
  el.className = 'toast ' + type;
  el.innerHTML = msg;
  host.appendChild(el);
  requestAnimationFrame(() => el.classList.add('show'));
  setTimeout(() => { el.classList.remove('show'); setTimeout(() => el.remove(), 300); }, 3000);
}
function download(name, data, mime = 'application/octet-stream') {
  const blob = data instanceof Blob ? data : new Blob([data], { type: mime });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800);
}
function debounce(fn, ms) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }

/* ---------- Modal ligero (móvil + escritorio) ---------- */
const Modal = (() => {
  let root, onCloseCb = null;
  function ensure() {
    if (root) return;
    root = $('#modalRoot');
    root.addEventListener('click', (e) => {
      if (e.target === root || e.target.closest('[data-modal-close]')) close();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && root && root.classList.contains('open')) close();
    });
  }
  function open({ title = '', body = '', foot = '', wide = false, onOpen = null, onClose = null } = {}) {
    ensure();
    onCloseCb = onClose;
    root.innerHTML = `<div class="modal-card ${wide ? 'wide' : ''}" role="dialog" aria-modal="true">
      <header class="modal-head"><h3>${title}</h3><button class="icon-btn sm" data-modal-close title="Cerrar">${icon('x', 18)}</button></header>
      <div class="modal-body">${body}</div>
      ${foot ? `<footer class="modal-foot">${foot}</footer>` : ''}
    </div>`;
    root.classList.add('open');
    root.setAttribute('aria-hidden', 'false');
    if (onOpen) onOpen(root.querySelector('.modal-card'));
  }
  function close() {
    if (!root) return;
    root.classList.remove('open');
    root.setAttribute('aria-hidden', 'true');
    if (onCloseCb) { const cb = onCloseCb; onCloseCb = null; cb(); }
  }
  return { open, close };
})();

const CAT_PALETTE = ['#f97316', '#3b82f6', '#10b981', '#8b5cf6', '#ef4444', '#14b8a6', '#eab308', '#ec4899', '#6366f1', '#84cc16', '#06b6d4', '#a855f7', '#f43f5e'];
function catColor(name) {
  let h = 7;
  for (const c of String(name || '')) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return CAT_PALETTE[h % CAT_PALETTE.length];
}

/* ---------- Iconos (SVG en línea) ---------- */
const ICONS = {
  dashboard: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
  tasks: '<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>',
  plan: '<rect x="3" y="3" width="18" height="18" rx="1.5"/><path d="M3 10h6v11"/><path d="M13 3v8h8"/><path d="M13 15h8"/>',
  settings: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
  home: '<path d="M3 10.5L12 3l9 7.5V21H3z"/><path d="M9 21v-6h6v6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6"/>',
  x: '<path d="M18 6L6 18M6 6l12 12"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  message: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  board: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18M15 3v18"/>',
  euro: '<path d="M4 10h12M4 14h9M19 6a7.7 7.7 0 0 0-5.2-2A7.9 7.9 0 0 0 6 12c0 4.4 3.5 8 7.8 8 2 0 3.8-.8 5.2-2"/>',
  pointer: '<path d="M4 4l7 17 2.5-7.5L21 11z"/>',
  move: '<path d="M5 9l-3 3 3 3M9 5l3-3 3 3M15 19l-3 3-3-3M19 9l3 3-3 3M2 12h20M12 2v20"/>',
  wall: '<rect x="2" y="9" width="20" height="6" rx="1" fill="currentColor" fill-opacity=".25"/><path d="M7 9v6M12 9v6M17 9v6"/>',
  quickwall: '<path d="M3 5h12v5H8v9H3z" fill="currentColor" fill-opacity=".22"/><path d="M3 5h12v5H8v9H3z"/><path d="M17 4l-3 5h4l-3 5M11 17h10M18 14l3 3-3 3"/>',
  arrowL: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  arrowR: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  arrowU: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  arrowD: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  wallrect: '<rect x="3" y="3" width="18" height="18" rx="1" fill="currentColor" fill-opacity=".25"/><rect x="7" y="7" width="10" height="10"/>',
  roomrect: '<rect x="4" y="4" width="16" height="16" rx="1" stroke-dasharray="3 2.5" fill="currentColor" fill-opacity=".12"/>',
  polygon: '<path d="M12 3l9 7-3 11H6L3 10z" fill="currentColor" fill-opacity=".12"/>',
  door: '<path d="M3 21h18"/><path d="M6 21V5"/><path d="M6 5a16 16 0 0 1 15 16" stroke-dasharray="2.5 2.5"/>',
  window: '<rect x="2" y="9" width="20" height="6"/><path d="M2 12h20"/>',
  dim: '<path d="M3 12h18M3 7v10M21 7v10M7 10l-4 2 4 2M17 10l4 2-4 2"/>',
  text: '<path d="M4 7V4h16v3M9 20h6M12 4v16"/>',
  sofa: '<path d="M4 18v-6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v6"/><path d="M2 12v6h20v-6"/><path d="M6 10V7a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v3"/><path d="M5 18v2M19 18v2"/>',
  bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  drop: '<path d="M12 2.7l5.7 5.6a8 8 0 1 1-11.4 0z"/>',
  ruler: '<path d="M3 17L17 3l4 4L7 21z"/><path d="M7 13l2 2M10 10l2 2M13 7l2 2"/>',
  undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>',
  redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9H9a5 5 0 0 0 0 10h3"/>',
  zoomin: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3M11 8v6M8 11h6"/>',
  zoomout: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3M8 11h6"/>',
  fit: '<path d="M3 8V3h5M21 8V3h-5M3 16v5h5M21 16v5h-5"/>',
  download: '<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>',
  upload: '<path d="M12 21V9M7 14l5-5 5 5M5 3h14"/>',
  layers: '<path d="M12 2l10 5-10 5L2 7z"/><path d="M2 12l10 5 10-5"/><path d="M2 17l10 5 10-5"/>',
  copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h8"/>',
  rotate: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
  flag: '<path d="M4 22V4M4 4h13l-2 4 2 4H4"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  grip: '<circle cx="9" cy="6" r="1.3" fill="currentColor" stroke="none"/><circle cx="15" cy="6" r="1.3" fill="currentColor" stroke="none"/><circle cx="9" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="15" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="9" cy="18" r="1.3" fill="currentColor" stroke="none"/><circle cx="15" cy="18" r="1.3" fill="currentColor" stroke="none"/>',
  check: '<path d="M20 6L9 17l-5-5"/>',
  checksq: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 12l3 3 5-6"/>',
  alert: '<path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
  tag: '<path d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L2 12V2h10l8.6 8.6a2 2 0 0 1 0 2.8z"/><circle cx="7" cy="7" r="1.5"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  pin: '<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  chevron: '<path d="M6 9l6 6 6-6"/>',
  magnet: '<path d="M6 3v8a6 6 0 0 0 12 0V3"/><path d="M6 7h4M14 7h4"/>',
  ortho: '<path d="M4 4v16h16"/><path d="M4 14h6v6"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="M21 15l-5-5L5 21"/>',
  split: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4L8.1 15.9M14.5 14.5L20 20M8.1 8.1L12 12"/>',
  flip: '<path d="M12 3v18"/><path d="M8 7l-5 5 5 5zM16 7l5 5-5 5z"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-5M12 8h.01"/>',
  file: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  grid: '<rect x="3" y="3" width="18" height="18" rx="1"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/>',
  trend: '<path d="M3 17l6-6 4 4 8-8"/><path d="M14 7h7v7"/>',
  hammer: '<path d="M15 12l-8.5 8.5a2.1 2.1 0 0 1-3-3L12 9"/><path d="M17.6 15L22 10.6 13.4 2 9 6.4z"/>',
  hint: '<path d="M9 18h6M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/>',
  cloud: '<path d="M17.5 19H9a7 7 0 1 1 6.7-9h1.8a4.5 4.5 0 1 1 0 9z"/>',
  cloudOk: '<path d="M17.5 19H9a7 7 0 1 1 6.7-9h1.8a4.5 4.5 0 1 1 0 9z"/><path d="M9 13.5l2 2 4-4"/>',
  cloudOff: '<path d="M2 2l20 20"/><path d="M17.5 19H9a7 7 0 0 1-1.3-13.9"/><path d="M12 5a7 7 0 0 1 3.7 5h1.8a4.5 4.5 0 0 1 3.7 7"/>',
  sync: '<path d="M21 12a9 9 0 0 0-15.5-6.4L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 15.5 6.4L21 16"/><path d="M21 21v-5h-5"/>',
  table: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18"/>',
  edit: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.1 2.1 0 0 1 3 3L12 15l-4 1 1-4z"/>',
  sliders: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
  tree: '<path d="M12 22v-7"/><path d="M12 3l6 7h-3l4 5H5l4-5H6z"/>',
  receipt: '<path d="M4 2v20l3-2 3 2 2-2 2 2 3-2 3 2V2l-3 2-3-2-2 2-2-2-3 2z"/><path d="M8 8h8M8 12h8M8 16h5"/>',
  camera: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
  phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/>',
  box: '<path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/>',
  scale: '<path d="M12 3v18M5 8h14M5 8l-2 7h4l-2-7zm14 0l-2 7h4l-2-7zM8 21h8"/>',
  gantt: '<path d="M3 6h10M7 12h12M5 18h8"/><circle cx="3" cy="6" r="1" fill="currentColor"/><circle cx="7" cy="12" r="1" fill="currentColor"/><circle cx="5" cy="18" r="1" fill="currentColor"/>',
  compare: '<rect x="3" y="4" width="18" height="16" rx="2"/><line x1="12" y1="2" x2="12" y2="22"/>',
  bank: '<path d="M3 10h18M5 10v8M9 10v8M15 10v8M19 10v8M2 18h20M12 3l9 5H3l9-5z"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  unlock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.4-2"/>',
  walk: '<circle cx="13" cy="4.5" r="2"/><path d="M9 21l2-6 3 2v4M11 15l1.5-5L16 12l3-1M9.5 11l3-1.5"/>',
  onion: '<path d="M12 3l9 4.5-9 4.5-9-4.5L12 3z"/><path d="M3 12.5l9 4.5 9-4.5" stroke-dasharray="2.5 2.5"/><path d="M3 17l9 4.5 9-4.5" opacity=".55"/>',
  wand: '<path d="M15 4V2M15 16v-2M8 9h2M20 9h2M17.8 11.8L19 13M17.8 6.2L19 5M3 21l9-9M12.2 6.2L11 5"/>',
  building: '<rect x="4" y="3" width="16" height="18" rx="1.5"/><path d="M4 9h16M4 15h16M9 21v-3h6v3"/>',
  smartphone: '<rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M12 18h.01"/>',
  paperclip: '<path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/>',
  pdf: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8M8 17h5"/>',
  external: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>',
};
function icon(name, size = 18, cls = '') {
  return `<svg class="ic ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;
}

/* ---------- Modelo de datos ---------- */
const DEFAULT_CATS = ['General', 'Trámites', 'Demolición', 'Albañilería', 'Electricidad', 'Fontanería', 'Carpintería', 'Pintura', 'Suelos', 'Cocina', 'Baño', 'Climatización', 'Exterior', 'Mobiliario'];
const PLAN_LEVELS = ['Sótano', 'Planta baja', 'Planta 1', 'Planta 2', 'Buhardilla', 'Cubierta', 'Parcela / Exterior'];

function blankTask() {
  return {
    id: uid(), title: 'Nueva tarea', desc: '', status: 'pendiente', priority: 'media',
    category: 'General', zone: '', start: '', due: '', costEst: 0, costReal: 0, provider: '',
    tags: [], subtasks: [], comments: [], links: [], created: Date.now(), updated: Date.now(),
  };
}

function blankExpense() {
  return {
    id: uid(),
    date: localISO(),
    origin: '',
    category: 'General',
    concept: '',
    amount: 0,
    totalAgreed: null,
    status: 'Pagado',
    invoice: '',
    remaining: null, // importe pendiente de este gasto/proveedor (null = liquidado)
    attachment: '',
    attachmentName: '',
    attachmentMime: '',
    notes: '',
    created: Date.now(),
  };
}

function blankPlan(name = 'Planta baja', level = 'Planta baja', scope = 'interior') {
  return { id: uid(), name, level, scope, bgImage: null, elements: [] };
}

function defaultLoan() {
  return {
    capital: 130000,
    rateCarencia: 3.75,
    totalYears: 30,
    carenciaMonths: 18,
    rateFixed: 2.75,
    fixedMonths: 18,
    euribor: 2.10,
    differential: 0.69,
    dispositions: Array.from({ length: 8 }, (_, i) => ({
      id: uid(),
      name: `Disp. ${i + 1}`,
      date: '',
      milestone: '',
      amount: 0,
    })),
  };
}

function defaultElectrical() {
  const d1 = 'id-general', d2 = 'id-cocina', d3 = 'id-ext';
  return {
    contractedKw: 5.75,
    voltage: 230,
    kwhPrice: 0.16,
    igaOn: true,
    differentials: [
      { id: d1, name: 'ID 1 · Vivienda General', amps: 40, ma: 30, on: true },
      { id: d2, name: 'ID 2 · Cocina y Climatización', amps: 40, ma: 30, on: true },
      { id: d3, name: 'ID 3 · Domótica, Exterior y Garaje', amps: 40, ma: 30, on: true },
    ],
    circuits: [
      { id: 'c1', code: 'C1', name: 'Iluminación general', diffId: d1, amps: 10, on: true, cable: '1,5 mm²', notes: 'Puntos de luz, focos, tiras LED' },
      { id: 'c2', code: 'C2', name: 'Tomas uso general', diffId: d1, amps: 16, on: true, cable: '2,5 mm²', notes: 'Enchufes salón y dormitorios' },
      { id: 'c5', code: 'C5', name: 'Baños y auxiliares cocina', diffId: d1, amps: 16, on: true, cable: '2,5 mm²', notes: 'Enchufes baño y encimera' },
      { id: 'c3', code: 'C3', name: 'Cocina y horno', diffId: d2, amps: 25, on: true, cable: '6 mm²', notes: 'Placa inducción y horno' },
      { id: 'c4', code: 'C4', name: 'Lavadora, lavavajillas y termo', diffId: d2, amps: 20, on: true, cable: '4 mm²', notes: 'Electrodomésticos de agua' },
      { id: 'c8', code: 'C8', name: 'Aire acondicionado (conductos)', diffId: d2, amps: 20, on: true, cable: '4 mm²', notes: 'Máquina interior/exterior AA' },
      { id: 'c12', code: 'C12', name: 'Domótica, persianas y garaje', diffId: d3, amps: 16, on: true, cable: '2,5 mm²', notes: 'Hub, persianas eléctricas, motor garaje' },
      { id: 'c13', code: 'C13', name: 'Cargador coche eléctrico (VE)', diffId: d3, amps: 32, on: true, cable: '6 mm²', notes: 'Punto de recarga garaje' },
    ],
  };
}

function emptyState() {
  const p = blankPlan('Planta baja', 'Planta baja', 'interior');
  return {
    version: 3,
    updatedAt: Date.now(),
    project: { name: 'Mi reforma', address: '', start: '', end: '', budget: 0 },
    settings: { theme: 'auto', units: 'm', planTheme: 'paper' },
    categories: [...DEFAULT_CATS],
    categoryBudgets: {},
    tasks: [],
    expenses: [],
    loan: defaultLoan(),
    electrical: defaultElectrical(),
    diary: [],
    contacts: [],
    materials: [],
    quotes: [],
    plans: [p],
    activePlan: p.id,
  };
}

function samplePlanInterior() {
  const W = (x1, y1, x2, y2, thick = 20, status = 'existente') => ({ id: uid(), type: 'wall', x1, y1, x2, y2, thick, status, height: 260, note: '' });
  const top = W(0, 0, 800, 0), right = W(800, 0, 800, 600), bottom = W(800, 600, 0, 600), left = W(0, 600, 0, 0);
  const mid = W(450, 0, 450, 600, 10), hz = W(450, 330, 800, 330, 10);
  const demo = W(0, 260, 250, 260, 10, 'demoler');
  const nuevo = W(250, 440, 250, 600, 10, 'nuevo');
  const els = [top, right, bottom, left, mid, hz, demo, nuevo];
  const R = (name, points, color, floor) => ({ id: uid(), type: 'room', name, points, color, floor, ceiling: 260, note: '' });
  els.push(R('Salón-cocina', [[10, 10], [445, 10], [445, 590], [10, 590]], '#fde68a', 'Porcelánico 60x60 gris'));
  els.push(R('Dormitorio', [[455, 10], [790, 10], [790, 325], [455, 325]], '#bfdbfe', 'Tarima flotante roble AC5'));
  els.push(R('Baño', [[455, 335], [790, 335], [790, 590], [455, 590]], '#a5f3fc', 'Porcelánico antideslizante C3'));
  const D = (wall, t, width, hinge, side, kind = 'abatible') => ({ id: uid(), type: 'door', wallId: wall.id, t, width, height: 210, kind, hinge, side, note: '' });
  const V = (wall, t, width, height, sill, kind = 'corredera') => ({ id: uid(), type: 'window', wallId: wall.id, t, width, height, sill, kind, note: '' });
  els.push(D(mid, 0.22, 80, 'left', -1), D(mid, 0.68, 70, 'right', -1, 'corredera'), D(bottom, 0.75, 90, 'right', 1));
  els.push(V(top, 0.28, 140, 120, 90), V(top, 0.78, 120, 120, 90, 'oscilobatiente'), V(right, 0.78, 60, 60, 140, 'abatible'));
  const F = (kind, name, w, h, x, y, angle = 0) => ({ id: uid(), type: 'furn', kind, name, w, h, x, y, angle, note: '' });
  els.push(
    F('sofa', 'Sofá', 210, 90, 220, 540, 180), F('mesa', 'Mesa', 160, 90, 230, 360),
    F('encimera', 'Encimera', 240, 60, 40, 135, 270), F('placa', 'Placa', 60, 60, 40, 70, 270), F('fregadero', 'Fregadero', 80, 60, 40, 190, 270),
    F('nevera', 'Frigorífico', 70, 65, 45, 300, 270),
    F('cama', 'Cama 150', 150, 200, 620, 110), F('mesita', 'Mesita', 45, 40, 515, 32), F('mesita', 'Mesita', 45, 40, 725, 32),
    F('armario', 'Armario', 180, 60, 760, 225, 90),
    F('inodoro', 'Inodoro', 40, 65, 520, 557, 180), F('lavabo', 'Lavabo', 60, 45, 620, 567, 180), F('ducha', 'Ducha', 120, 80, 725, 375)
  );
  const S = (kind, x, y, angle, height) => ({ id: uid(), type: 'sym', kind, x, y, angle, height, note: '' });
  els.push(
    S('luz', 228, 300, 0, 260), S('luz', 622, 168, 0, 260), S('luz', 622, 462, 0, 260),
    S('enchufe', 18, 450, 0, 30), S('tv', 300, 582, -90, 30), S('enchufe2', 340, 582, -90, 30),
    S('interruptor', 270, 582, -90, 110), S('cuadro', 120, 582, -90, 180),
    S('enchufe', 505, 18, 90, 30), S('enchufe', 690, 18, 90, 30), S('conmutador', 463, 190, 0, 110),
    S('aguaFria', 605, 582, -90, 55), S('aguaCaliente', 635, 582, -90, 55), S('desague', 725, 375, 0, 0), S('extractor', 560, 400, 0, 240)
  );
  els.push({ id: uid(), type: 'dim', x1: 0, y1: 0, x2: 800, y2: 0, offset: -60, text: '' });
  els.push({ id: uid(), type: 'dim', x1: 0, y1: 600, x2: 0, y2: 0, offset: -60, text: '' });
  els.push({ id: uid(), type: 'text', x: 125, y: 240, text: 'Tabique a demoler', size: 14, color: '' });
  return { id: uid(), name: 'Planta baja – Propuesta', level: 'Planta baja', scope: 'interior', elements: els };
}

function samplePlanExterior() {
  const W = (x1, y1, x2, y2, thick = 20, status = 'existente') => ({ id: uid(), type: 'wall', x1, y1, x2, y2, thick, status, height: 180, note: '' });
  const R = (name, points, color, floor) => ({ id: uid(), type: 'room', name, points, color, floor, ceiling: 0, note: '' });
  const F = (kind, name, w, h, x, y, angle = 0) => ({ id: uid(), type: 'furn', kind, name, w, h, x, y, angle, note: '' });
  const els = [
    W(0, 0, 1200, 0, 20), W(1200, 0, 1200, 800, 20), W(1200, 800, 0, 800, 20), W(0, 800, 0, 0, 20),
    R('Porche / Terraza', [[10, 10], [600, 10], [600, 320], [10, 320]], '#fed7aa', 'Porcelánico exterior C3'),
    R('Jardín', [[10, 325], [1190, 325], [1190, 790], [10, 790]], '#bbf7d0', 'Césped natural'),
    R('Acceso / Garaje', [[605, 10], [1190, 10], [1190, 320], [605, 320]], '#e5e7eb', 'Hormigón impreso'),
    F('piscina', 'Piscina 6×3', 600, 300, 800, 560, 0),
    F('pergola', 'Pérgola', 400, 260, 250, 165, 0),
    F('mesa', 'Mesa exterior', 200, 100, 250, 165, 0),
    F('coche', 'Plaza coche', 450, 200, 900, 165, 0),
    F('arbol', 'Árbol', 140, 140, 150, 620, 0),
    F('barbacoa', 'Barbacoa', 140, 70, 520, 60, 0),
    { id: uid(), type: 'dim', x1: 0, y1: 0, x2: 1200, y2: 0, offset: -65, text: '' },
    { id: uid(), type: 'dim', x1: 0, y1: 800, x2: 0, y2: 0, offset: -65, text: '' },
  ];
  return { id: uid(), name: 'Patio y jardín', level: 'Parcela / Exterior', scope: 'exterior', elements: els };
}

function sampleState() {
  const st = emptyState();
  st.project = { name: 'Reforma de la vivienda', address: 'C/ Ejemplo 12', start: addDays(-10), end: addDays(80), budget: 30000 };
  const T = (title, category, extra = {}) => Object.assign(blankTask(), { title, category }, extra);
  const sub = (text, done = false) => ({ id: uid(), text, done });
  const com = (text, daysAgo = 0) => ({ id: uid(), text, date: Date.now() - daysAgo * 86400000 });
  st.tasks = [
    T('Pedir 3 presupuestos de reforma integral', 'General', { priority: 'urgente', status: 'en_curso', due: addDays(3), subtasks: [sub('Empresa A – Reformas López', true), sub('Empresa B – Construcciones Sur'), sub('Empresa C – autónomo recomendado')], comments: [com('La empresa A viene el jueves a medir.', 1)], tags: ['presupuesto'] }),
    T('Solicitar licencia de obra menor', 'Trámites', { priority: 'alta', status: 'en_curso', due: addDays(7), costEst: 250, subtasks: [sub('Descargar formulario del ayuntamiento', true), sub('Presupuesto firmado por el contratista'), sub('Pagar tasa ICIO')], comments: [com('En el ayuntamiento me dicen que tarda unas 2-3 semanas.', 2)] }),
    T('Demoler tabique entre cocina y salón', 'Demolición', { priority: 'alta', zone: 'Salón-cocina', costEst: 600, start: addDays(20), due: addDays(22), desc: 'Comprobar antes que no es muro de carga.', subtasks: [sub('Confirmar con arquitecto que no es estructural'), sub('Contratar contenedor de escombros')] }),
    T('Nueva instalación eléctrica', 'Electricidad', { priority: 'alta', costEst: 3500, due: addDays(35), subtasks: [sub('Definir puntos de luz y enchufes en el plano', true), sub('Cuadro nuevo con diferenciales por zonas'), sub('Boletín eléctrico (CIE)')], comments: [com('El electricista recomienda 2 circuitos para cocina.', 0)], tags: ['boletín'] }),
    T('Cambiar tomas de agua y desagües del baño', 'Fontanería', { priority: 'media', zone: 'Baño', costEst: 1200, due: addDays(30) }),
    T('Elegir azulejo y plato de ducha', 'Baño', { zone: 'Baño', due: addDays(14), costEst: 900 }),
    T('Pintar toda la vivienda', 'Pintura', { priority: 'baja', costEst: 1500, due: addDays(70) }),
    T('Medir ventanas para presupuesto de carpintería', 'Carpintería', { status: 'hecho', subtasks: [sub('Ventana salón', true), sub('Ventana dormitorio', true), sub('Ventana baño', true)] }),
  ];
  const E = (date, origin, category, concept, amount, status, invoice) => Object.assign(blankExpense(), { date, origin, category, concept, amount, status, invoice });
  st.expenses = [
    E(addDays(-9), 'Disp. 1', 'Trámites', 'Ayuntamiento · Tasa licencia obra menor', 245.5, 'Pagado', 'LIC-2026-014'),
    E(addDays(-5), 'Disp. 1', 'Demolición', 'Contenedores Norte · Contenedor escombros 6m³', 320, 'Pagado', 'FAC-0891'),
    E(addDays(-2), 'Disp. 1', 'Albañilería', 'Reformas López · Señal inicio obra (30%)', 2800, 'Pagado', 'FAC-2026-102'),
    E(addDays(5), 'Disp. 2', 'Electricidad', 'Instalaciones Luz · Material cuadro y cableado', 1450, 'Pendiente', 'PRE-441'),
  ];
  st.loan.dispositions[0].date = addDays(-12);
  st.loan.dispositions[0].milestone = 'Primera disposición · Inicio de obra';
  st.loan.dispositions[0].amount = 15000;
  st.loan.dispositions[1].date = addDays(-1);
  st.loan.dispositions[1].milestone = 'Segunda disposición · Albañilería y carpintería';
  st.loan.dispositions[1].amount = 15000;
  st.contacts = [
    { id: uid(), name: 'Reformas López', role: 'Albañilería', phone: '+34 600 123 456', email: 'lopez@ejemplo.com', notes: 'Encargado de obra principal' },
    { id: uid(), name: 'Carlos (Electricista)', role: 'Electricidad', phone: '+34 611 222 333', email: '', notes: 'Lleva boletín CIE' },
  ];
  st.materials = [
    { id: uid(), name: 'Porcelánico 60×60 gris', zone: 'Salón-cocina', qty: 29.5, unit: 'm²', unitPrice: 28, store: 'Leroy Merlin', ref: 'REF-6060', status: 'Elegido', notes: 'Incluye +10% merma' },
    { id: uid(), name: 'Tarima flotante roble AC5', zone: 'Dormitorio', qty: 12.1, unit: 'm²', unitPrice: 24, store: 'Obramat', ref: 'AC5-ROB', status: 'Pedido', notes: '' },
  ];
  st.quotes = [
    { id: uid(), category: 'Carpintería', provider: 'Ventanas Norte', amount: 4200, days: 25, includes: 'PVC triple vidrio + persianas + instalación', excludes: 'Remates de albañilería', status: 'Elegido', notes: '' },
    { id: uid(), category: 'Carpintería', provider: 'Aluminios Sur', amount: 4850, days: 35, includes: 'Aluminio RPT + instalación', excludes: 'Retirada ventanas viejas', status: 'En estudio', notes: '' },
  ];
  const p1 = samplePlanInterior();
  const p2 = samplePlanExterior();
  st.plans = [p1, p2];
  st.activePlan = p1.id;
  return st;
}

/* ---------- Sincronización segura multi-dispositivo con GitHub (API REST Contents + Historial) ---------- */
const GitHubSync = (() => {
  const CFG_KEY = 'mi-reforma:gh:v1';
  const META_KEY = 'mi-reforma:gh:meta:v1';
  const BACKUP_KEY = 'mi-reforma:backup:conflict';
  let cfg = Object.assign({ owner: '', repo: '', branch: 'main', path: 'data/reforma.json', token: '', auto: true }, safeJSON(localStorage.getItem(CFG_KEY)) || {});
  let meta = Object.assign({ syncedSha: '', syncedUpdatedAt: 0, dirtySinceSync: false }, safeJSON(localStorage.getItem(META_KEY)) || {});
  // Autodetección si está publicado en *.github.io/<repo>
  if (!cfg.owner && /\.github\.io$/i.test(location.hostname)) {
    cfg.owner = location.hostname.split('.')[0];
    const seg = location.pathname.split('/').filter(Boolean)[0];
    if (seg && !cfg.repo) cfg.repo = seg;
  }
  let status = 'idle'; // idle | syncing | synced | error | offline
  let lastSync = null;
  let lastPullAt = 0;
  let lastError = '';
  let remoteSha = meta.syncedSha || null;
  let timer = null;
  let inFlight = false;
  let queued = false;
  let initialPullDone = false;
  let pendingPushAfterInit = false;
  let conflictOpen = false;
  const subs = [];

  const emit = () => subs.forEach((f) => { try { f(); } catch (e) { /* noop */ } });
  const isConfigured = () => !!(cfg.owner && cfg.repo && cfg.token && cfg.path);
  const saveMeta = (patch) => {
    meta = Object.assign({}, meta, patch);
    try { localStorage.setItem(META_KEY, JSON.stringify(meta)); } catch (e) { /* noop */ }
  };
  const markDirty = () => { saveMeta({ dirtySinceSync: true }); };
  const saveCfg = (next) => {
    cfg = Object.assign({}, cfg, next);
    localStorage.setItem(CFG_KEY, JSON.stringify(cfg));
    emit();
  };
  const b64Encode = (str) => {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  };
  const b64Decode = (b64) => {
    const bin = atob(b64.replace(/\s/g, ''));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  };

  function apiUrl() {
    const path = cfg.path.replace(/^\/+/, '').split('/').map(encodeURIComponent).join('/');
    return `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/contents/${path}`;
  }
  function commitsUrl(perPage = 16) {
    const path = cfg.path.replace(/^\/+/, '');
    return `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/commits?sha=${encodeURIComponent(cfg.branch || 'main')}&path=${encodeURIComponent(path)}&per_page=${perPage}&_=${Date.now()}`;
  }
  function headers() {
    const h = { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
    if (cfg.token) h.Authorization = 'Bearer ' + cfg.token.trim();
    return h;
  }

  async function fetchRemote(refOverride = null) {
    if (!cfg.owner || !cfg.repo || !cfg.path) return null;
    const ref = refOverride || cfg.branch || 'main';
    const url = `${apiUrl()}?ref=${encodeURIComponent(ref)}&_=${Date.now()}`;
    const res = await fetch(url, { headers: headers(), cache: 'no-store' });
    if (res.status === 404) { if (!refOverride) remoteSha = null; return { missing: true }; }
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `HTTP ${res.status}`);
    }
    const json = await res.json();
    if (!refOverride) remoteSha = json.sha;
    const data = safeJSON(b64Decode(json.content || ''));
    return { sha: json.sha, data };
  }

  function hasSuspiciousPlanLoss(remData, locData) {
    if (!remData || !Array.isArray(remData.plans) || !locData || !Array.isArray(locData.plans)) return null;
    if (Store._explicitPlanWipe) return null;
    for (const rp of remData.plans) {
      const rLen = (rp.elements || []).length;
      if (rLen < 5) continue;
      const lp = locData.plans.find((p) => p.id === rp.id || p.name === rp.name);
      const lLen = lp ? (lp.elements || []).length : 0;
      if (lLen < Math.ceil(rLen * 0.45)) return { name: rp.name, remoteCount: rLen, localCount: lLen };
    }
    return null;
  }

  function mergeStates(remData, locData) {
    const merged = clone(remData);
    merged.updatedAt = Date.now();
    // Para cada plano, conservar el que tenga más elementos y añadir planos nuevos que solo existan en local
    const byId = new Map((merged.plans || []).map((p) => [p.id, p]));
    (locData.plans || []).forEach((lp) => {
      const rp = byId.get(lp.id) || (merged.plans || []).find((x) => x.name === lp.name);
      if (!rp) merged.plans.push(clone(lp));
      else if ((lp.elements || []).length > (rp.elements || []).length) {
        rp.elements = clone(lp.elements);
        if (lp.bgImage && !rp.bgImage) rp.bgImage = lp.bgImage;
      }
    });
    // Unir categorías, tareas y gastos sin perder ninguno
    if (!Array.isArray(merged.categories)) merged.categories = [...DEFAULT_CATS];
    const catLower = new Set(merged.categories.map((c) => String(c || '').trim().toLowerCase()));
    (locData.categories || []).forEach((c) => {
      const clean = String(c || '').trim();
      if (clean && !catLower.has(clean.toLowerCase())) {
        catLower.add(clean.toLowerCase());
        merged.categories.push(clean);
      }
    });
    ['tasks', 'expenses', 'diary', 'contacts', 'materials', 'quotes'].forEach((k) => {
      const map = new Map((merged[k] || []).map((x) => [x.id, x]));
      (locData[k] || []).forEach((x) => { if (x && x.id && !map.has(x.id)) merged[k].push(clone(x)); });
    });
    merged.categoryBudgets = Object.assign({}, locData.categoryBudgets || {}, merged.categoryBudgets || {});
    return merged;
  }

  function openConflictModal(rem, reason = '') {
    if (conflictOpen || !rem || !rem.data) return;
    conflictOpen = true;
    clearTimeout(timer);
    try { localStorage.setItem(BACKUP_KEY, JSON.stringify(Store.state)); } catch (e) { /* noop */ }
    const remPlans = (rem.data.plans || []).map((p) => `${esc(p.name)} (<b>${(p.elements || []).length}</b> elem.)`).join(' · ');
    const locPlans = (Store.state.plans || []).map((p) => `${esc(p.name)} (<b>${(p.elements || []).length}</b> elem.)`).join(' · ');
    const remDate = rem.data.updatedAt ? fmtDateTime(rem.data.updatedAt) : 'Desconocida';
    const locDate = Store.state.updatedAt ? fmtDateTime(Store.state.updatedAt) : 'Desconocida';

    Modal.open({
      title: 'Protección de sincronización entre dispositivos',
      wide: true,
      onClose: () => { conflictOpen = false; },
      body: `<div class="callout" style="margin-bottom:14px">${icon('alert', 18)}
          <div><b>Se ha bloqueado un guardado automático para proteger tus planos.</b><br>
          ${reason ? esc(reason) + '<br>' : ''}GitHub contiene cambios guardados desde otro dispositivo (PC / iPad / móvil). Elige qué versión quieres conservar:</div>
        </div>
        <div class="grid2" style="margin-bottom:12px">
          <div class="card" style="padding:12px 14px">
            <b>En GitHub (nube)</b>
            <div class="muted small" style="margin:4px 0 8px">Actualizado: ${remDate}</div>
            <div class="small">${remPlans || 'Sin planos'}</div>
          </div>
          <div class="card" style="padding:12px 14px">
            <b>En este navegador</b>
            <div class="muted small" style="margin:4px 0 8px">Actualizado: ${locDate}</div>
            <div class="small">${locPlans || 'Sin planos'}</div>
          </div>
        </div>`,
      foot: `
        <button class="btn" id="cfForceLocal">${icon('upload', 15)} Subir este dispositivo</button>
        <button class="btn" id="cfMerge">${icon('layers', 15)} Combinar (conservar planos más completos)</button>
        <button class="btn primary" id="cfUseRemote">${icon('download', 15)} Usar versión de GitHub (Recomendado)</button>`,
      onOpen(card) {
        $('#cfUseRemote', card).addEventListener('click', () => {
          conflictOpen = false;
          Modal.close();
          Store.applyRemote(rem.data, rem.sha);
          toast('Versión de GitHub cargada de forma segura', 'success');
        });
        $('#cfMerge', card).addEventListener('click', async () => {
          conflictOpen = false;
          Modal.close();
          const merged = mergeStates(rem.data, Store.state);
          remoteSha = rem.sha;
          saveMeta({ syncedSha: rem.sha, syncedUpdatedAt: rem.data.updatedAt || 0, dirtySinceSync: true });
          Store.replace(merged, { forceOverwrite: true });
          toast('Planos y datos combinados sin pérdidas y guardados en GitHub', 'success');
        });
        $('#cfForceLocal', card).addEventListener('click', async () => {
          if (!confirm('¿Seguro que quieres sobrescribir GitHub con los datos de este navegador?')) return;
          conflictOpen = false;
          Modal.close();
          remoteSha = rem.sha;
          saveMeta({ syncedSha: rem.sha, dirtySinceSync: true });
          await push({ silent: false, forceOverwrite: true });
        });
      },
    });
  }

  async function pull({ force = false, silent = false, isInitial = false } = {}) {
    lastPullAt = Date.now();
    if (!isConfigured()) {
      try {
        const res = await fetch(`${cfg.path}?_=${Date.now()}`, { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          if (data && Array.isArray(data.plans) && (force || !Store.hasUserLocal || !meta.dirtySinceSync || (data.updatedAt || 0) > (Store.state.updatedAt || 0))) {
            Store.applyRemote(data, '');
            if (!silent) toast('Datos cargados desde GitHub Pages', 'success');
            initialPullDone = true;
            return true;
          }
        }
      } catch (e) { /* sin archivo estático */ }
      initialPullDone = true;
      return false;
    }
    status = 'syncing'; lastError = ''; emit();
    try {
      const r = await fetchRemote();
      initialPullDone = true;
      if (r && r.missing) {
        status = 'idle'; emit();
        if (!silent) toast('Aún no existe el archivo en el repositorio. Se creará al guardar.', 'info');
        if (pendingPushAfterInit) { pendingPushAfterInit = false; schedulePush(); }
        return false;
      }
      if (r && r.data) {
        const remTs = r.data.updatedAt || 0;
        const locTs = Store.state.updatedAt || 0;
        const isNewRemoteSha = !!(r.sha && r.sha !== meta.syncedSha);
        const planLoss = hasSuspiciousPlanLoss(r.data, Store.state);

        if (force) {
          clearTimeout(timer); pendingPushAfterInit = false;
          Store.applyRemote(r.data, r.sha);
          lastSync = Date.now(); status = 'synced'; emit();
          if (!silent) toast('Datos cargados desde GitHub', 'success');
          return true;
        }

        // Si GitHub tiene un commit nuevo y este dispositivo NO tenía ediciones pendientes sin subir (o GitHub es más reciente), descargar SIEMPRE antes de permitir cualquier subida
        if (isNewRemoteSha && (!meta.dirtySinceSync || remTs >= locTs)) {
          clearTimeout(timer); pendingPushAfterInit = false;
          Store.applyRemote(r.data, r.sha);
          lastSync = Date.now(); status = 'synced'; emit();
          if (!silent || isInitial) toast('Sincronizado con la última versión de GitHub', 'success');
          return true;
        }

        // Si ambos cambiaron o este navegador tiene un plano vacío frente a uno completo en GitHub: pedir confirmación en vez de machacar
        if ((isNewRemoteSha && meta.dirtySinceSync && remTs < locTs) || planLoss) {
          lastSync = Date.now(); status = 'synced'; emit();
          openConflictModal(r, planLoss ? `El plano «${planLoss.name}» tiene ${planLoss.remoteCount} elementos en GitHub frente a ${planLoss.localCount} en este dispositivo.` : '');
          return false;
        }

        // Mismo SHA ya sincronizado
        if (!meta.syncedSha && r.sha) saveMeta({ syncedSha: r.sha, syncedUpdatedAt: remTs });
      }
      lastSync = Date.now(); status = 'synced'; emit();
      if (pendingPushAfterInit && meta.dirtySinceSync) { pendingPushAfterInit = false; schedulePush(); }
      return false;
    } catch (e) {
      initialPullDone = true;
      status = navigator.onLine ? 'error' : 'offline';
      lastError = e.message || 'Error de conexión';
      emit();
      if (!silent) toast('Error al leer GitHub: ' + esc(lastError), 'error');
      return false;
    }
  }

  async function push({ silent = false, forceOverwrite = false } = {}) {
    if (!isConfigured()) return false;
    if (conflictOpen && !forceOverwrite) return false;
    // Nunca subir a ciegas si aún no se ha comprobado GitHub al abrir la app
    if (!initialPullDone && !forceOverwrite) {
      pendingPushAfterInit = true;
      await pull({ silent: true, isInitial: true });
      if (conflictOpen || !meta.dirtySinceSync) return false;
    }
    if (inFlight) { queued = true; return false; }
    inFlight = true;
    status = 'syncing'; lastError = ''; emit();
    try {
      const attempt = async (retry) => {
        // Comprobar siempre el estado actual en GitHub antes de escribir para impedir pisar cambios hechos en otro dispositivo
        let rem = null;
        try { rem = await fetchRemote(); } catch (e) { if (!remoteSha) throw e; }
        if (!forceOverwrite && rem && rem.data) {
          const remChangedElsewhere = !!(meta.syncedSha && rem.sha && rem.sha !== meta.syncedSha);
          const firstUnsyncedNewerRemote = !meta.syncedSha && (rem.data.updatedAt || 0) > (Store.state.updatedAt || 0);
          const planLoss = hasSuspiciousPlanLoss(rem.data, Store.state);
          if (remChangedElsewhere || firstUnsyncedNewerRemote || planLoss) {
            openConflictModal(rem, planLoss ? `El plano «${planLoss.name}» tiene ${planLoss.remoteCount} elementos en GitHub y solo ${planLoss.localCount} aquí.` : 'Otro dispositivo guardó cambios más recientes en GitHub.');
            return 'conflict';
          }
        }
        const payload = {
          message: `Actualizar reforma (${new Date().toLocaleString('es-ES')})`,
          content: b64Encode(JSON.stringify(Store.state, null, 2)),
          branch: cfg.branch || 'main',
        };
        if (remoteSha) payload.sha = remoteSha;
        const res = await fetch(apiUrl(), {
          method: 'PUT',
          headers: Object.assign({ 'Content-Type': 'application/json' }, headers()),
          body: JSON.stringify(payload),
        });
        if (res.status === 409 && retry) {
          const fresh = await fetchRemote();
          if (!forceOverwrite && fresh && fresh.data) {
            openConflictModal(fresh, 'GitHub acaba de recibir un cambio desde otro dispositivo.');
            return 'conflict';
          }
          return attempt(false);
        }
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.message || `HTTP ${res.status}`);
        }
        const out = await res.json();
        remoteSha = out.content ? out.content.sha : remoteSha;
        saveMeta({ syncedSha: remoteSha || '', syncedUpdatedAt: Store.state.updatedAt || Date.now(), dirtySinceSync: false });
        Store._explicitPlanWipe = false;
        return 'ok';
      };
      const resState = await attempt(true);
      if (resState === 'conflict') {
        status = 'idle';
        return false;
      }
      lastSync = Date.now(); status = 'synced'; lastError = '';
      if (!silent) toast('Guardado en GitHub', 'success');
      return true;
    } catch (e) {
      status = navigator.onLine ? 'error' : 'offline';
      lastError = e.message || 'Error al guardar';
      if (!silent) toast('No se pudo guardar en GitHub: ' + esc(lastError), 'error');
      return false;
    } finally {
      inFlight = false;
      emit();
      if (queued && !conflictOpen) { queued = false; schedulePush(); } else queued = false;
    }
  }

  function schedulePush(opts = {}) {
    if (!isConfigured() || (!cfg.auto && !opts.forceOverwrite)) return;
    if (!initialPullDone && !opts.forceOverwrite) {
      pendingPushAfterInit = true;
      return;
    }
    clearTimeout(timer);
    timer = setTimeout(() => push({ silent: true, forceOverwrite: !!opts.forceOverwrite }), 1400);
  }

  async function openHistoryModal() {
    if (!cfg.owner || !cfg.repo || !cfg.path) {
      toast('Configura primero el usuario y repositorio de GitHub en Ajustes', 'warn');
      return;
    }
    Modal.open({
      title: 'Historial de versiones en GitHub (Recuperar planos)',
      wide: true,
      body: `<div id="ghHistList" class="muted small" style="padding:12px 0">Consultando historial de commits en GitHub…</div>`,
      foot: `<button class="btn" data-modal-close>Cerrar</button>`,
      async onOpen(card) {
        const box = $('#ghHistList', card);
        try {
          const res = await fetch(commitsUrl(18), { headers: headers(), cache: 'no-store' });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const commits = await res.json();
          if (!Array.isArray(commits) || !commits.length) {
            box.innerHTML = '<p class="muted">No se encontraron versiones anteriores en este repositorio.</p>';
            return;
          }
          box.innerHTML = `<p class="muted small" style="margin:0 0 10px">Pulsa <b>Inspeccionar</b> en cualquier punto de guardado para ver cuántos elementos tenía cada planta y restaurar solo un plano o todo el proyecto:</p>
            <div style="display:flex;flex-direction:column;gap:8px;max-height:58vh;overflow-y:auto">
              ${commits.map((c) => {
                const sha = c.sha;
                const dt = c.commit?.author?.date ? fmtDateTime(c.commit.author.date) : sha.slice(0, 7);
                const msg = c.commit?.message?.split('\n')[0] || 'Guardado';
                return `<div class="card" style="padding:10px 12px" data-csha="${esc(sha)}">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
                    <div><b>${esc(dt)}</b> <code style="font-size:11px;opacity:.7">${esc(sha.slice(0, 7))}</code><div class="muted small">${esc(msg)}</div></div>
                    <button class="btn sm" data-ha="inspect" data-sha="${esc(sha)}">${icon('eye', 14)} Inspeccionar / Restaurar</button>
                  </div>
                  <div class="gh-hist-det" style="display:none;margin-top:10px;padding-top:10px;border-top:1px solid var(--border)"></div>
                </div>`;
              }).join('')}
            </div>`;
          const loaded = new Map();
          box.addEventListener('click', async (ev) => {
            const btn = ev.target.closest('[data-ha]'); if (!btn) return;
            const sha = btn.dataset.sha;
            const row = btn.closest('[data-csha]');
            const det = $('.gh-hist-det', row);
            if (btn.dataset.ha === 'inspect') {
              det.style.display = 'block';
              det.innerHTML = '<span class="muted small">Cargando contenido de esta versión…</span>';
              try {
                const r = await fetchRemote(sha);
                if (!r || !r.data) throw new Error('Sin datos JSON');
                loaded.set(sha, r.data);
                const plansHtml = (r.data.plans || []).map((p) => `
                  <button class="btn sm" data-ha="restorePlan" data-sha="${esc(sha)}" data-pid="${esc(p.id)}" data-pname="${esc(p.name)}">
                    ${icon('plan', 14)} Restaurar solo «${esc(p.name)}» (${(p.elements || []).length} elem.)
                  </button>`).join(' ');
                det.innerHTML = `<div class="small" style="margin-bottom:8px"><b>Planos en esta copia:</b> ${(r.data.plans || []).map((p) => `${esc(p.name)}: <b>${(p.elements || []).length}</b> elem.`).join(' · ')} · Gastos: ${(r.data.expenses || []).length} · Tareas: ${(r.data.tasks || []).length}</div>
                  <div style="display:flex;gap:6px;flex-wrap:wrap">
                    ${plansHtml}
                    <button class="btn sm primary" data-ha="restoreAll" data-sha="${esc(sha)}">${icon('rotate', 14)} Restaurar proyecto completo</button>
                  </div>`;
              } catch (err) {
                det.innerHTML = `<span class="danger-txt small">Error: ${esc(err.message)}</span>`;
              }
            } else if (btn.dataset.ha === 'restorePlan') {
              const snap = loaded.get(sha); if (!snap) return;
              const srcPlan = (snap.plans || []).find((p) => p.id === btn.dataset.pid || p.name === btn.dataset.pname);
              if (!srcPlan) return;
              if (!confirm(`¿Restaurar el plano «${srcPlan.name}» (${(srcPlan.elements || []).length} elementos) de esta versión sin tocar el resto de tus planos ni gastos?`)) return;
              const idx = Store.state.plans.findIndex((p) => p.id === srcPlan.id || p.name === srcPlan.name);
              if (idx >= 0) Store.state.plans[idx] = clone(srcPlan);
              else Store.state.plans.push(clone(srcPlan));
              Store.state.activePlan = srcPlan.id;
              Modal.close();
              Store.saveNow({ forceOverwrite: true });
              Store.emit(true);
              toast(`Plano «${srcPlan.name}» restaurado y guardado en GitHub`, 'success');
            } else if (btn.dataset.ha === 'restoreAll') {
              const snap = loaded.get(sha); if (!snap) return;
              if (!confirm('¿Restaurar TODOS los planos, gastos y tareas de esta versión?')) return;
              Modal.close();
              Store.replace(clone(snap), { forceOverwrite: true });
              Store.emit(true);
              toast('Versión completa restaurada y guardada en GitHub', 'success');
            }
          });
        } catch (err) {
          box.innerHTML = `<div class="danger-txt small">No se pudo leer el historial de GitHub: ${esc(err.message)}</div>`;
        }
      },
    });
  }

  async function test() {
    if (!cfg.owner || !cfg.repo || !cfg.token) throw new Error('Rellena usuario, repositorio y token');
    const res = await fetch(`https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}`, { headers: headers(), cache: 'no-store' });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `HTTP ${res.status}`);
    }
    const repo = await res.json();
    return { fullName: repo.full_name, priv: repo.private, push: !!(repo.permissions && repo.permissions.push) };
  }

  async function uploadRepoBinary(repoRelPath, dataUrl, commitLabel = '') {
    if (!isConfigured() || !dataUrl || !dataUrl.startsWith('data:')) return null;
    const b64 = dataUrl.split(',')[1] || '';
    if (!b64) return null;
    const cleanPath = repoRelPath.replace(/^\/+/, '').split('/').map(encodeURIComponent).join('/');
    const url = `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/contents/${cleanPath}`;
    const branch = cfg.branch || 'main';
    let existingSha = null;
    try {
      const chk = await fetch(`${url}?ref=${encodeURIComponent(branch)}&_=${Date.now()}`, { headers: headers(), cache: 'no-store' });
      if (chk.ok) { const j = await chk.json(); existingSha = j.sha || null; }
    } catch (_) {}
    const msg = commitLabel || (repoRelPath.includes('/facturas/') ? `Subir factura / justificante (${repoRelPath})` : `Subir foto de obra (${repoRelPath})`);
    const payload = { message: msg, content: b64, branch };
    if (existingSha) payload.sha = existingSha;
    const res = await fetch(url, {
      method: 'PUT',
      headers: Object.assign({ 'Content-Type': 'application/json' }, headers()),
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return repoRelPath;
  }

  function inferMimeFromPath(repoRelPath, fallback = 'application/octet-stream') {
    const p = String(repoRelPath || '').toLowerCase().split('?')[0];
    if (p.endsWith('.pdf')) return 'application/pdf';
    if (p.endsWith('.png')) return 'image/png';
    if (p.endsWith('.webp')) return 'image/webp';
    if (p.endsWith('.jpg') || p.endsWith('.jpeg')) return 'image/jpeg';
    return fallback;
  }

  async function fetchRepoFileDataUrl(repoRelPath, defaultMime = '') {
    if (!cfg.owner || !cfg.repo) return repoRelPath;
    const mime = defaultMime || inferMimeFromPath(repoRelPath, 'image/jpeg');
    const cleanPath = repoRelPath.replace(/^\/+/, '').split('/').map(encodeURIComponent).join('/');
    const url = `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/contents/${cleanPath}?ref=${encodeURIComponent(cfg.branch || 'main')}`;
    const res = await fetch(url, { headers: headers() });
    if (!res.ok) return repoRelPath;
    const j = await res.json();
    if (j && j.content) return `data:${mime};base64,${j.content.replace(/\s/g, '')}`;
    // Si el PDF o imagen supera 1 MB, GitHub Contents devuelve sha sin content: leer vía Git Blobs API
    if (j && j.sha) {
      try {
        const bUrl = `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/git/blobs/${encodeURIComponent(j.sha)}`;
        const bRes = await fetch(bUrl, { headers: headers() });
        if (bRes.ok) {
          const bj = await bRes.json();
          if (bj && bj.content) return `data:${mime};base64,${bj.content.replace(/\s/g, '')}`;
        }
      } catch (_) {}
    }
    return j.download_url || repoRelPath;
  }

  async function fetchRepoImageDataUrl(repoRelPath) {
    return fetchRepoFileDataUrl(repoRelPath, 'image/jpeg');
  }

  // Al volver a la pestaña / desbloquear móvil o iPad, comprobar siempre primero si hay cambios nuevos en GitHub
  const pullOnWake = () => {
    if (document.visibilityState === 'hidden') return;
    if (Date.now() - lastPullAt > 8000 && !inFlight && !conflictOpen) {
      pull({ silent: true });
    }
  };
  document.addEventListener('visibilitychange', pullOnWake);
  window.addEventListener('focus', pullOnWake);
  window.addEventListener('online', () => {
    PhotoStore.flushPending().catch(() => {});
    if (isConfigured()) pull({ silent: true }).then(() => { if (meta.dirtySinceSync && cfg.auto) push({ silent: true }); });
  });

  return {
    get cfg() { return cfg; },
    get status() { return navigator.onLine === false ? 'offline' : status; },
    get lastSync() { return lastSync; },
    get lastError() { return lastError; },
    isConfigured, saveCfg, pull, push, schedulePush, test, openHistoryModal, markDirty, saveMeta,
    uploadRepoBinary, fetchRepoImageDataUrl, fetchRepoFileDataUrl,
    on(fn) { subs.push(fn); },
  };
})();

/* ---------- Almacén externo de fotos (IndexedDB offline + subida a data/fotos/ en GitHub) ---------- */
const PhotoStore = (() => {
  const DB_NAME = 'mi-reforma-photos-v1';
  const STORE_NAME = 'photos';
  const PENDING_KEY = 'mi-reforma:pending-photos:v1';
  const memCache = new Map();
  let dbProm = null;

  function openDB() {
    if (dbProm) return dbProm;
    if (typeof indexedDB === 'undefined') return Promise.resolve(null);
    dbProm = new Promise((resolve) => {
      try {
        const req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME);
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch (_) { resolve(null); }
    });
    return dbProm;
  }

  async function putLocal(key, dataUrl) {
    memCache.set(key, dataUrl);
    const db = await openDB();
    if (!db) return;
    await new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(dataUrl, key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch (_) { resolve(); }
    });
  }

  async function getLocal(key) {
    if (memCache.has(key)) return memCache.get(key);
    const db = await openDB();
    if (!db) return null;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).get(key);
        req.onsuccess = () => {
          if (req.result) memCache.set(key, req.result);
          resolve(req.result || null);
        };
        req.onerror = () => resolve(null);
      } catch (_) { resolve(null); }
    });
  }

  function normPendingPath(idOrPath) {
    const s = String(idOrPath || '').trim();
    if (!s) return '';
    return s.includes('/') ? s : `data/fotos/${s}.jpg`;
  }

  function addPending(relPath) {
    const p = normPendingPath(relPath);
    if (!p) return;
    const arr = safeJSON(localStorage.getItem(PENDING_KEY)) || [];
    if (!arr.includes(p)) {
      arr.push(p);
      try { localStorage.setItem(PENDING_KEY, JSON.stringify(arr)); } catch (_) {}
    }
  }

  function removePending(relPath) {
    const p = normPendingPath(relPath);
    const arr = (safeJSON(localStorage.getItem(PENDING_KEY)) || []).filter((x) => normPendingPath(x) !== p);
    try { localStorage.setItem(PENDING_KEY, JSON.stringify(arr)); } catch (_) {}
  }

  async function saveAttachment(dataUrl, { customId = null, folder = 'data/facturas', ext = 'pdf' } = {}) {
    if (!dataUrl) return '';
    if (!dataUrl.startsWith('data:')) return dataUrl;
    const cleanExt = String(ext || 'pdf').toLowerCase().replace(/[^a-z0-9]/g, '') || 'pdf';
    const id = customId || ('doc_' + uid());
    const relPath = `${folder.replace(/\/+$/, '')}/${id}.${cleanExt}`;
    await putLocal(relPath, dataUrl);
    if (GitHubSync.isConfigured() && navigator.onLine !== false) {
      try {
        await GitHubSync.uploadRepoBinary(relPath, dataUrl);
        removePending(relPath);
        return relPath;
      } catch (_) {
        addPending(relPath);
        return relPath;
      }
    }
    if (GitHubSync.isConfigured()) addPending(relPath);
    return relPath;
  }

  async function savePhoto(dataUrl, customId = null) {
    return saveAttachment(dataUrl, { customId: customId || ('f_' + uid()), folder: 'data/fotos', ext: 'jpg' });
  }

  async function flushPending() {
    if (!GitHubSync.isConfigured() || navigator.onLine === false) return 0;
    const arr = safeJSON(localStorage.getItem(PENDING_KEY)) || [];
    let uploaded = 0;
    for (const raw of arr) {
      const relPath = normPendingPath(raw);
      const dataUrl = await getLocal(relPath);
      if (!dataUrl) { removePending(relPath); continue; }
      try {
        await GitHubSync.uploadRepoBinary(relPath, dataUrl);
        removePending(relPath);
        uploaded++;
      } catch (_) {}
    }
    return uploaded;
  }

  async function resolve(ref, mimeHint = '') {
    if (!ref) return '';
    if (ref.startsWith('data:') || ref.startsWith('blob:') || /^https?:/i.test(ref)) return ref;
    const cached = await getLocal(ref);
    if (cached) return cached;
    // Intentar primero ruta relativa estática (GitHub Pages / servidor local)
    try {
      const r = await fetch(ref);
      if (r.ok) {
        const blob = await r.blob();
        const dataUrl = await new Promise((res) => {
          const fr = new FileReader();
          fr.onload = () => res(fr.result);
          fr.onerror = () => res(ref);
          fr.readAsDataURL(blob);
        });
        if (typeof dataUrl === 'string' && dataUrl.startsWith('data:')) await putLocal(ref, dataUrl);
        return dataUrl;
      }
    } catch (_) {}
    // Respaldo para repositorios privados o recién subidos usando API de GitHub
    if (GitHubSync.isConfigured()) {
      try {
        const apiSrc = await GitHubSync.fetchRepoFileDataUrl(ref, mimeHint);
        if (apiSrc && apiSrc.startsWith('data:')) await putLocal(ref, apiSrc);
        return apiSrc;
      } catch (_) {}
    }
    return ref;
  }

  function dataUrlToBlob(dataUrl, fallbackMime = 'application/octet-stream') {
    if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:')) return null;
    const comma = dataUrl.indexOf(',');
    if (comma < 0) return null;
    const head = dataUrl.slice(5, comma);
    const mime = (head.split(';')[0] || fallbackMime).trim();
    const b64 = dataUrl.slice(comma + 1).replace(/\s/g, '');
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type: mime });
  }

  function isPdfRef(ref, mime = '') {
    if (/pdf/i.test(String(mime || ''))) return true;
    const s = String(ref || '');
    return /^data:application\/pdf/i.test(s) || /\.pdf(\?|#|$)/i.test(s);
  }

  function openAttachmentModal(ref, { title = 'Factura / Justificante', fileName = '', mime = '', subtitle = '' } = {}) {
    if (!ref) return;
    let activeBlobUrl = null;
    Modal.open({
      title: esc(title || 'Factura / Justificante'),
      wide: true,
      onClose: () => {
        if (activeBlobUrl) { URL.revokeObjectURL(activeBlobUrl); activeBlobUrl = null; }
      },
      body: `<div id="attViewerHost" style="min-height:240px;display:grid;place-items:center"><span class="muted small">Cargando documento…</span></div>`,
      foot: `<div id="attViewerFoot" style="display:flex;gap:8px;flex-wrap:wrap;width:100%;justify-content:flex-end"><button class="btn primary" data-modal-close>Cerrar</button></div>`,
      async onOpen(card) {
        const host = $('#attViewerHost', card);
        const foot = $('#attViewerFoot', card);
        try {
          const isPdfHint = isPdfRef(ref, mime) || isPdfRef(fileName, mime);
          const resolved = await resolve(ref, isPdfHint ? 'application/pdf' : (mime || ''));
          if (!host.isConnected) return;
          const isPdf = isPdfHint || isPdfRef(resolved, mime);
          const dlMime = isPdf ? 'application/pdf' : (mime || 'image/jpeg');
          const safeName = (fileName || title || (isPdf ? 'factura.pdf' : 'justificante.jpg')).replace(/[\\/:*?"<>|]+/g, '_');
          const finalName = isPdf && !/\.pdf$/i.test(safeName) ? safeName + '.pdf' : (!isPdf && !/\.(jpg|jpeg|png|webp)$/i.test(safeName) ? safeName + '.jpg' : safeName);

          let viewUrl = resolved;
          let blobObj = null;
          if (resolved && resolved.startsWith('data:')) {
            blobObj = dataUrlToBlob(resolved, dlMime);
            if (blobObj) {
              activeBlobUrl = URL.createObjectURL(blobObj);
              viewUrl = activeBlobUrl;
            }
          }

          if (!viewUrl) throw new Error('No se encontró el archivo adjunto.');

          if (isPdf) {
            host.style.display = 'block';
            host.innerHTML = `
              ${subtitle ? `<div class="muted small" style="margin-bottom:8px">${esc(subtitle)}</div>` : ''}
              <div class="pdf-viewer-frame">
                <iframe src="${esc(viewUrl)}#toolbar=1&view=FitH" title="${esc(finalName)}"></iframe>
              </div>
              <p class="muted small" style="margin:8px 0 0">${icon('info', 14)} En iPad / iPhone también puedes pulsar <b>Abrir a pantalla completa</b> para leer todas las páginas o compartir el PDF.</p>`;
          } else {
            host.style.display = 'block';
            host.innerHTML = `
              ${subtitle ? `<div class="muted small" style="margin-bottom:8px">${esc(subtitle)}</div>` : ''}
              <img src="${esc(viewUrl)}" alt="${esc(finalName)}" style="width:100%;max-height:72vh;object-fit:contain;border-radius:10px;display:block;background:var(--surface-2)">`;
          }

          foot.innerHTML = `
            <a class="btn" href="${esc(viewUrl)}" target="_blank" rel="noopener">${icon('external', 15)} Abrir a pantalla completa</a>
            <button class="btn" id="attDownloadBtn">${icon('download', 15)} Descargar (${esc(finalName)})</button>
            <button class="btn primary" data-modal-close>Cerrar</button>`;
          $('#attDownloadBtn', foot)?.addEventListener('click', () => {
            if (blobObj) download(finalName, blobObj, dlMime);
            else {
              const a = document.createElement('a');
              a.href = viewUrl; a.download = finalName; a.target = '_blank';
              document.body.appendChild(a); a.click(); a.remove();
            }
          });
        } catch (err) {
          host.innerHTML = `<div class="danger-txt small">No se pudo abrir el documento: ${esc(err.message || 'Error')}</div>`;
        }
      },
    });
  }

  function hydrate(container = document) {
    if (!container) return;
    $$('img[data-photo-ref]', container).forEach((img) => {
      const ref = img.dataset.photoRef;
      if (!ref || img.dataset.hydratedRef === ref) return;
      img.dataset.hydratedRef = ref;
      if (ref.startsWith('data:')) { img.src = ref; return; }
      const mem = memCache.get(ref);
      if (mem) { img.src = mem; return; }
      resolve(ref).then((src) => { if (src && img.isConnected) img.src = src; });
    });
  }

  async function externalizeInlinePhotos() {
    if (!Store.state) return 0;
    let moved = 0;
    for (const d of (Store.state.diary || [])) {
      if (d.photo && d.photo.startsWith('data:')) {
        d.photo = await savePhoto(d.photo, 'd_' + d.id);
        moved++;
      }
    }
    for (const p of (Store.state.plans || [])) {
      for (const el of (p.elements || [])) {
        if (el.type === 'pin' && el.photo && el.photo.startsWith('data:')) {
          el.photo = await savePhoto(el.photo, 'p_' + el.id);
          moved++;
        }
      }
    }
    for (const e of (Store.state.expenses || [])) {
      if (e.attachment && e.attachment.startsWith('data:')) {
        const isP = isPdfRef(e.attachment, e.attachmentMime);
        e.attachment = await saveAttachment(e.attachment, { customId: 'fac_' + e.id, folder: 'data/facturas', ext: isP ? 'pdf' : 'jpg' });
        moved++;
      }
    }
    if (moved > 0) Store.saveNow();
    return moved;
  }

  return { savePhoto, saveAttachment, resolve, hydrate, flushPending, externalizeInlinePhotos, openAttachmentModal, isPdfRef, dataUrlToBlob };
})();

/* ---------- Almacenamiento ---------- */
const Store = {
  KEY: 'mi-reforma:data:v1',
  state: null,
  savedAt: null,
  hasUserLocal: false,
  _explicitPlanWipe: false,
  _subs: [],
  _t: null,
  load() {
    const raw = localStorage.getItem(this.KEY);
    const d = raw ? safeJSON(raw) : null;
    this.hasUserLocal = !!d;
    this.state = this.migrate(d || sampleState());
    if (!d) this.saveLocalOnly();
  },
  migrate(d) {
    const base = emptyState();
    d = Object.assign({}, base, d || {});
    d.version = 3;
    d.updatedAt = d.updatedAt || Date.now();
    d.project = Object.assign({}, base.project, d.project || {});
    d.settings = Object.assign({}, base.settings, d.settings || {});
    if (!Array.isArray(d.categories) || !d.categories.length) d.categories = [...base.categories];
    // Normalizar y deduplicar categorías existentes (respetando mayúsculas/acentos originales)
    const canonCats = [];
    const byLower = new Map();
    const ensureCat = (raw) => {
      const clean = String(raw || '').trim();
      if (!clean) return '';
      const low = clean.toLowerCase();
      if (byLower.has(low)) return byLower.get(low);
      byLower.set(low, clean);
      canonCats.push(clean);
      return clean;
    };
    d.categories.forEach(ensureCat);
    if (!canonCats.length) base.categories.forEach(ensureCat);

    d.tasks = (Array.isArray(d.tasks) ? d.tasks : []).map((t) => {
      const n = Object.assign(blankTask(), t);
      ['tags', 'subtasks', 'comments', 'links'].forEach((k) => { if (!Array.isArray(n[k])) n[k] = []; });
      n.category = ensureCat(n.category) || 'General';
      return n;
    });
    d.expenses = (Array.isArray(d.expenses) ? d.expenses : []).map((e) => {
      const n = Object.assign(blankExpense(), e);
      n.amount = num(n.amount, 0);
      n.category = ensureCat(n.category) || 'General';
      n.remaining = (n.remaining === '' || n.remaining === null || n.remaining === undefined) ? null : num(n.remaining, null);
      n.totalAgreed = (n.totalAgreed === '' || n.totalAgreed === null || n.totalAgreed === undefined) ? null : num(n.totalAgreed, null);
      n.attachment = String(n.attachment || '');
      n.attachmentName = String(n.attachmentName || '');
      n.attachmentMime = String(n.attachmentMime || '');
      return n;
    });
    d.loan = Object.assign({}, defaultLoan(), d.loan || {});
    if (!Array.isArray(d.loan.dispositions) || !d.loan.dispositions.length) d.loan.dispositions = defaultLoan().dispositions;
    d.loan.dispositions = d.loan.dispositions.map((x, i) => Object.assign({ id: uid(), name: `Disp. ${i + 1}`, date: '', milestone: '', amount: 0 }, x, { amount: num(x.amount, 0) }));
    const defE = defaultElectrical();
    d.electrical = Object.assign({}, defE, d.electrical || {});
    if (!Array.isArray(d.electrical.differentials) || !d.electrical.differentials.length) d.electrical.differentials = defE.differentials;
    if (!Array.isArray(d.electrical.circuits) || !d.electrical.circuits.length) d.electrical.circuits = defE.circuits;
    ['diary', 'contacts', 'materials', 'quotes'].forEach((k) => { if (!Array.isArray(d[k])) d[k] = []; });
    d.quotes.forEach((q) => { if (q && q.category) q.category = ensureCat(q.category); });
    const rawBudgets = (d.categoryBudgets && typeof d.categoryBudgets === 'object' && !Array.isArray(d.categoryBudgets)) ? d.categoryBudgets : {};
    d.categoryBudgets = {};
    Object.entries(rawBudgets).forEach(([k, v]) => {
      const c = ensureCat(k);
      const val = num(v, 0);
      if (c && val > 0) d.categoryBudgets[c] = (d.categoryBudgets[c] || 0) + val;
    });
    d.categories = canonCats;
    if (!Array.isArray(d.plans) || !d.plans.length) d.plans = base.plans;
    d.plans.forEach((p) => {
      if (!Array.isArray(p.elements)) p.elements = [];
      if (!p.id) p.id = uid();
      if (!p.name) p.name = 'Planta';
      if (!p.scope) p.scope = /exterior|patio|jard[ií]n|parcela|terraza/i.test(p.name) ? 'exterior' : 'interior';
      if (!p.level) p.level = p.scope === 'exterior' ? 'Parcela / Exterior' : 'Planta baja';
      if (p.bgImage === undefined) p.bgImage = null;
    });
    if (!d.plans.find((p) => p.id === d.activePlan)) d.activePlan = d.plans[0].id;
    return d;
  },
  applyRemote(data, sha = null) {
    clearTimeout(this._t);
    this._t = null;
    this.state = this.migrate(data);
    try { localStorage.setItem(this.KEY, JSON.stringify(this.state)); } catch (e) { /* noop */ }
    this.savedAt = Date.now();
    this.hasUserLocal = true;
    GitHubSync.saveMeta({
      syncedSha: sha !== null ? sha : (GitHubSync.cfg ? undefined : ''),
      syncedUpdatedAt: this.state.updatedAt || Date.now(),
      dirtySinceSync: false,
    });
    this.emit(true);
  },
  saveLocalOnly() {
    try {
      localStorage.setItem(this.KEY, JSON.stringify(this.state));
      this.savedAt = Date.now();
    } catch (e) { /* noop */ }
    this.emit(false);
  },
  saveNow({ sync = true, forceOverwrite = false } = {}) {
    clearTimeout(this._t);
    this._t = null;
    this.state.updatedAt = Date.now();
    try {
      localStorage.setItem(this.KEY, JSON.stringify(this.state));
      this.savedAt = Date.now();
      this.hasUserLocal = true;
    } catch (e) {
      toast('No se ha podido guardar: el almacenamiento del navegador está lleno.', 'error');
    }
    if (sync) GitHubSync.markDirty();
    this.emit(false);
    if (sync) GitHubSync.schedulePush({ forceOverwrite });
  },
  save() {
    clearTimeout(this._t);
    this._t = setTimeout(() => this.saveNow(), 220);
  },
  replace(data, opts = {}) {
    this._explicitPlanWipe = true;
    this.state = this.migrate(data);
    this.saveNow({ sync: true, forceOverwrite: !!opts.forceOverwrite });
  },
  allCategories() {
    const s = this.state;
    if (!s) return [...DEFAULT_CATS];
    if (!Array.isArray(s.categories)) s.categories = [...DEFAULT_CATS];
    const byLower = new Map();
    s.categories.forEach((c) => {
      const clean = String(c || '').trim();
      if (clean && !byLower.has(clean.toLowerCase())) byLower.set(clean.toLowerCase(), clean);
    });
    const collect = (raw) => {
      const clean = String(raw || '').trim();
      if (!clean) return;
      const low = clean.toLowerCase();
      if (!byLower.has(low)) {
        byLower.set(low, clean);
        s.categories.push(clean);
      }
    };
    (s.expenses || []).forEach((e) => collect(e && e.category));
    (s.tasks || []).forEach((t) => collect(t && t.category));
    (s.quotes || []).forEach((q) => collect(q && q.category));
    return [...byLower.values()];
  },
  addCategory(rawName) {
    const clean = String(rawName || '').trim();
    if (!clean) return { added: false, name: '' };
    const all = this.allCategories();
    const existing = all.find((c) => c.toLowerCase() === clean.toLowerCase());
    if (existing) return { added: false, name: existing };
    this.state.categories.push(clean);
    this.save();
    return { added: true, name: clean };
  },
  renameCategory(oldName, rawNewName) {
    const clean = String(rawNewName || '').trim();
    if (!clean || !oldName) return false;
    const s = this.state;
    const dup = s.categories.find((c) => c !== oldName && c.toLowerCase() === clean.toLowerCase());
    const finalName = dup || clean;
    if (dup) {
      s.categories = s.categories.filter((c) => c !== oldName);
    } else {
      const idx = s.categories.indexOf(oldName);
      if (idx >= 0) s.categories[idx] = finalName;
      else s.categories.push(finalName);
    }
    (s.tasks || []).forEach((x) => { if (x.category === oldName) x.category = finalName; });
    (s.expenses || []).forEach((x) => { if (x.category === oldName) x.category = finalName; });
    (s.quotes || []).forEach((x) => { if (x.category === oldName) x.category = finalName; });
    if (s.categoryBudgets && s.categoryBudgets[oldName] !== undefined) {
      s.categoryBudgets[finalName] = (num(s.categoryBudgets[finalName], 0) || 0) + num(s.categoryBudgets[oldName], 0);
      if (oldName !== finalName) delete s.categoryBudgets[oldName];
    }
    this.save();
    return finalName;
  },
  deleteCategory(name, fallback = 'General') {
    const s = this.state;
    if (!s || s.categories.length <= 1) return false;
    const target = fallback && fallback !== name ? fallback : (s.categories.find((c) => c !== name) || 'General');
    if (!s.categories.includes(target)) s.categories.unshift(target);
    s.categories = s.categories.filter((c) => c !== name);
    (s.tasks || []).forEach((x) => { if (x.category === name) x.category = target; });
    (s.expenses || []).forEach((x) => { if (x.category === name) x.category = target; });
    (s.quotes || []).forEach((x) => { if (x.category === name) x.category = target; });
    if (s.categoryBudgets && s.categoryBudgets[name] !== undefined) {
      delete s.categoryBudgets[name];
    }
    this.save();
    return target;
  },
  setCategoryBudget(cat, amount) {
    const s = this.state;
    if (!s) return;
    if (!s.categoryBudgets || typeof s.categoryBudgets !== 'object') s.categoryBudgets = {};
    const all = this.allCategories();
    const canon = all.find((c) => c.toLowerCase() === String(cat || '').trim().toLowerCase()) || String(cat || '').trim();
    if (!canon) return;
    const val = Math.max(0, num(amount, 0));
    Object.keys(s.categoryBudgets).forEach((k) => {
      if (k.toLowerCase() === canon.toLowerCase() && k !== canon) delete s.categoryBudgets[k];
    });
    if (val > 0) s.categoryBudgets[canon] = val;
    else delete s.categoryBudgets[canon];
    this.save();
  },
  categoryBudgetInfo(cat) {
    const s = this.state;
    if (!s || !cat) return { amount: 0, source: '' };
    const low = String(cat).trim().toLowerCase();
    const cb = s.categoryBudgets || {};
    for (const [k, v] of Object.entries(cb)) {
      if (k.toLowerCase() === low && num(v, 0) > 0) return { amount: num(v, 0), source: 'manual' };
    }
    const qSum = (s.quotes || []).filter((q) => q && q.status === 'Elegido' && String(q.category || '').trim().toLowerCase() === low)
      .reduce((a, q) => a + num(q.amount, 0), 0);
    if (qSum > 0) return { amount: qSum, source: 'quote' };
    const tSum = (s.tasks || []).filter((t) => t && String(t.category || '').trim().toLowerCase() === low)
      .reduce((a, t) => a + num(t.costEst, 0), 0);
    if (tSum > 0) return { amount: tSum, source: 'tasks' };
    return { amount: 0, source: '' };
  },
  getCategoryBudget(cat) {
    return this.categoryBudgetInfo(cat).amount;
  },
  on(fn) { this._subs.push(fn); },
  emit(fromRemote = false) { this._subs.forEach((f) => { try { f(fromRemote); } catch (e) { console.error(e); } }); },
};
window.addEventListener('beforeunload', () => { if (Store._t) Store.saveNow({ sync: false }); });
