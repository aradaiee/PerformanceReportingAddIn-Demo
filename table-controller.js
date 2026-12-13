/* GlobalTableController — shared responsive table sizing and user column resizing. */
(() => {
  'use strict';
  const STORAGE_KEY = 'PRA.GlobalTableWidths.v1';
  const MIN_WIDTH = 68;
  const MAX_WIDTH = 520;
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  let resizeState = null;
  let resizeTimer = 0;

  function readPreferences() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'); }
    catch (_) { return {}; }
  }
  function writePreferences(value) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(value)); }
    catch (_) { /* The table remains usable even when storage is unavailable. */ }
  }
  function keyFor(table) { return table.dataset.tableKey || table.id; }
  function headersFor(table) {
    const row = $('thead tr', table);
    return row ? $$('th', row) : [];
  }
  function headerKey(th) { return (th.textContent || '').replace(/\s+/g, ' ').trim(); }
  function visibleColumn(th) { return getComputedStyle(th).display !== 'none'; }
  function ensureColgroup(table, count) {
    let group = $(':scope > colgroup', table);
    if (!group) {
      group = document.createElement('colgroup');
      table.insertBefore(group, table.firstChild);
    }
    while (group.children.length < count) group.appendChild(document.createElement('col'));
    while (group.children.length > count) group.lastElementChild.remove();
    return [...group.children];
  }
  function wrapperFor(table) {
    let wrapper = table.closest('.table-scroll, .table-wrap');
    if (!wrapper) {
      wrapper = document.createElement('div');
      table.parentNode.insertBefore(wrapper, table);
      wrapper.appendChild(table);
    }
    wrapper.classList.add('global-table-scroll');
    return wrapper;
  }
  function measureText(text, font) {
    const canvas = measureText.canvas || (measureText.canvas = document.createElement('canvas'));
    const ctx = canvas.getContext('2d');
    if (!ctx) return String(text).length * 7;
    ctx.font = font || '12px sans-serif';
    return ctx.measureText(String(text || '')).width;
  }
  function contentWidth(table, index, th) {
    const header = headerKey(th);
    const font = getComputedStyle(th).font;
    let max = measureText(header, font);
    const rows = $$('tbody tr', table).slice(0, 100);
    rows.forEach(row => {
      const cell = row.children[index];
      if (!cell || cell.colSpan > 1) return;
      max = Math.max(max, measureText(cell.textContent.replace(/\s+/g, ' ').trim(), getComputedStyle(cell).font));
    });
    const longText = /عنوان|شرح|راهبرد|هدف|موضوع|توضیحات|پیشنهادی|مشارکت/.test(header);
    const cap = longText ? 360 : 230;
    return Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, Math.ceil(max + 28), cap));
  }
  function updateTableWidth(table, cols) {
    const visibleWidths = cols.reduce((sum, col) => sum + (col.style.display === 'none' ? 0 : (parseFloat(col.style.width) || MIN_WIDTH)), 0);
    const wrapper = wrapperFor(table);
    const available = Math.max(240, wrapper.clientWidth || table.parentElement?.clientWidth || 640);
    table.style.width = `${Math.max(available, visibleWidths)}px`;
    table.style.minWidth = '100%';
  }
  function applyWidths(table, widths) {
    const headers = headersFor(table);
    const cols = ensureColgroup(table, headers.length);
    headers.forEach((th, i) => {
      const visible = visibleColumn(th);
      cols[i].style.display = visible ? '' : 'none';
      const width = Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, Number(widths[i]) || contentWidth(table, i, th)));
      cols[i].style.width = `${width}px`;
      const handle = $('.global-column-resizer', th);
      if (handle) handle.setAttribute('aria-label', `تغییر عرض ستون ${headerKey(th)}`);
    });
    updateTableWidth(table, cols);
  }
  function autoFit(table) {
    const headers = headersFor(table);
    const widths = headers.map((th, i) => contentWidth(table, i, th));
    applyWidths(table, widths);
    return widths;
  }
  function savedWidths(table) {
    const all = readPreferences();
    const stored = all[keyFor(table)];
    if (!stored) return null;
    return headersFor(table).map((th, i) => {
      const value = stored[headerKey(th)];
      return Number.isFinite(value) ? value : null;
    });
  }
  function saveWidths(table) {
    const all = readPreferences();
    const entry = {};
    const headers = headersFor(table);
    const cols = ensureColgroup(table, headers.length);
    headers.forEach((th, i) => {
      if (visibleColumn(th)) entry[headerKey(th)] = Math.round(parseFloat(cols[i].style.width) || cols[i].getBoundingClientRect().width);
    });
    all[keyFor(table)] = entry;
    writePreferences(all);
  }
  function refresh(table) {
    const saved = savedWidths(table);
    if (saved && saved.some(Number.isFinite)) {
      const current = headersFor(table).map((th, i) => saved[i] || contentWidth(table, i, th));
      applyWidths(table, current);
    } else autoFit(table);
  }
  function addHandle(th, table, index) {
    if ($('.global-column-resizer', th)) return;
    th.classList.add('global-resizable-header');
    const handle = document.createElement('span');
    handle.className = 'global-column-resizer';
    handle.setAttribute('role', 'separator');
    handle.setAttribute('tabindex', '0');
    handle.setAttribute('aria-orientation', 'vertical');
    handle.setAttribute('aria-label', `تغییر عرض ستون ${headerKey(th)}`);
    handle.title = 'برای تغییر عرض، بکشید';
    handle.dataset.columnIndex = String(index);
    th.appendChild(handle);
    handle.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      const cols = ensureColgroup(table, headersFor(table).length);
      const col = cols[index];
      const current = parseFloat(col.style.width) || col.getBoundingClientRect().width || 120;
      const direction = event.key === 'ArrowLeft' ? 1 : -1;
      col.style.width = `${Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, current + direction * 10))}px`;
      updateTableWidth(table, cols);
      saveWidths(table);
    });
  }
  function ensureToolbar(table, wrapper) {
    if ($('.global-table-toolbar', wrapper)) return;
    const toolbar = document.createElement('div');
    toolbar.className = 'global-table-toolbar';
    toolbar.innerHTML = '<span class="global-table-tools-label">تنظیم ستون‌ها</span><button type="button" data-table-autofit>تنظیم خودکار عرض</button><button type="button" data-table-reset>بازنشانی عرض‌ها</button>';
    wrapper.insertBefore(toolbar, table);
    toolbar.addEventListener('click', event => {
      const auto = event.target.closest('[data-table-autofit]');
      const reset = event.target.closest('[data-table-reset]');
      if (!auto && !reset) return;
      const prefs = readPreferences();
      delete prefs[keyFor(table)];
      writePreferences(prefs);
      autoFit(table);
    });
  }
  function initializeTable(table) {
    if (table.dataset.globalTableReady === 'true') return;
    table.dataset.globalTableReady = 'true';
    const headers = headersFor(table);
    if (!headers.length) return;
    table.classList.add('global-data-table');
    const wrapper = wrapperFor(table);
    ensureToolbar(table, wrapper);
    headers.forEach((th, i) => addHandle(th, table, i));
    refresh(table);
    const body = $('tbody', table);
    if (body && 'MutationObserver' in window) {
      const observer = new MutationObserver(() => {
        const saved = savedWidths(table);
        if (!saved || !saved.some(Number.isFinite)) autoFit(table);
        else refresh(table);
      });
      observer.observe(body, { childList: true, subtree: true, characterData: true });
    }
  }
  function init() {
    $$('table[data-global-table]').forEach(initializeTable);
    window.addEventListener('resize', () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => $$('table[data-global-table]').forEach(refresh), 120);
    }, { passive: true });
    document.addEventListener('pointerdown', event => {
      const handle = event.target.closest('.global-column-resizer');
      if (!handle) return;
      const table = handle.closest('table');
      const index = Number(handle.dataset.columnIndex);
      const cols = ensureColgroup(table, headersFor(table).length);
      const col = cols[index];
      const startWidth = parseFloat(col.style.width) || col.getBoundingClientRect().width || 120;
      resizeState = { handle, table, index, col, startX: event.clientX, startWidth };
      handle.classList.add('is-resizing');
      try { handle.setPointerCapture(event.pointerId); } catch (_) {}
      event.preventDefault();
    });
    document.addEventListener('pointermove', event => {
      if (!resizeState) return;
      const delta = event.clientX - resizeState.startX;
      const width = Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, resizeState.startWidth - delta));
      resizeState.col.style.width = `${width}px`;
      updateTableWidth(resizeState.table, ensureColgroup(resizeState.table, headersFor(resizeState.table).length));
    });
    const finishResize = () => {
      if (!resizeState) return;
      resizeState.handle.classList.remove('is-resizing');
      saveWidths(resizeState.table);
      resizeState = null;
    };
    document.addEventListener('pointerup', finishResize);
    document.addEventListener('pointercancel', finishResize);
  }
  window.PRA_initGlobalTables = init;
})();
