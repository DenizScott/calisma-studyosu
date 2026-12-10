/**
 * Zihin Haritası, Karşılaştırma Tabloları ve Kronoloji bileşeni
 */

import { esc } from '../utils.js';

export function createMindmapController(container, ctx) {
  let modFilter = 'all';
  let viewMode = 'mindmap';
  let query = '';
  let initialized = false;

  function ensureShell() {
    if (initialized) return;
    initialized = true;
    container.innerHTML = `
      <div class="card">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
          <div class="pill-bar" id="mmPills" style="margin:0;"></div>
          <input type="search" id="mmSearchInput" class="search-input" placeholder="🔍 Tarih, antlaşma, kişi veya kavram ara (örn: Lozan, 1924, Montrö)...">
        </div>
        <div class="pill-bar" style="margin-top:12px; margin-bottom:0;">
          <button class="pill active" data-view="mindmap" type="button">🌳 Zihin Haritası</button>
          <button class="pill" data-view="tables" type="button">⚖️ Karşılaştırma Tabloları</button>
          <button class="pill" data-view="timeline" type="button">📅 Kronoloji</button>
          <button class="btn btn-sm" id="mmOpenAll" type="button" style="margin-left:auto;">Tümünü Aç</button>
          <button class="btn btn-sm" id="mmCloseAll" type="button">Tümünü Kapat</button>
        </div>
      </div>
      <div id="mmBody"></div>
    `;

    container.querySelector('#mmSearchInput').addEventListener('input', (e) => {
      query = e.target.value.trim().toLocaleLowerCase('tr-TR');
      renderBody();
    });
    container.querySelectorAll('[data-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        viewMode = btn.dataset.view;
        container.querySelectorAll('[data-view]').forEach((b) => b.classList.toggle('active', b.dataset.view === viewMode));
        renderBody();
      });
    });
    container.querySelector('#mmOpenAll').addEventListener('click', () => {
      container.querySelectorAll('#mmBody .branch-card').forEach((c) => c.classList.remove('collapsed'));
    });
    container.querySelector('#mmCloseAll').addEventListener('click', () => {
      container.querySelectorAll('#mmBody .branch-card').forEach((c) => c.classList.add('collapsed'));
    });
  }

  function matches(text) {
    if (!query) return true;
    return String(text || '').toLocaleLowerCase('tr-TR').includes(query);
  }

  function renderPills() {
    const wrap = container.querySelector('#mmPills');
    wrap.innerHTML = '';
    const items = [
      { id: 'all', label: `Tümü (${ctx.modules.length} Modül)` },
      ...ctx.modules.map((m) => ({ id: m.id, label: `Modül ${m.order}` }))
    ];
    items.forEach((item) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pill' + (modFilter === item.id ? ' active' : '');
      btn.textContent = item.label;
      btn.addEventListener('click', () => {
        modFilter = item.id;
        renderPills();
        renderBody();
      });
      wrap.appendChild(btn);
    });
  }

  function renderBody() {
    const mods = modFilter === 'all' ? ctx.modules : ctx.modules.filter((m) => m.id === modFilter);
    const body = container.querySelector('#mmBody');

    if (viewMode === 'mindmap') {
      let html = '';
      mods.forEach((m) => {
        const branches = (m.mindmap?.branches || []).map((br) => ({
          ...br,
          nodes: (br.nodes || []).filter((n) => matches(`${br.title} ${n.label} ${n.detail} ${n.source}`))
        })).filter((br) => br.nodes.length > 0);
        if (!branches.length) return;

        html += `
          <div class="card">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:12px;">
              <div>
                <span class="badge ${m.priority === 'vize_sonrasi' ? 'badge-high' : 'badge-pre'}">Modül ${m.order}</span>
                <h2 style="display:inline; margin-left:8px;">${esc(m.mindmap.root || m.title)}</h2>
              </div>
              <span class="tiny muted">${esc((m.source_pdfs || []).join(', '))}</span>
            </div>
            ${branches.map((br) => `
              <div class="branch-card">
                <button class="branch-head" type="button">
                  <span>📌 ${esc(br.title)}</span>
                  <span class="badge badge-accent">${esc(br.tag || `${br.nodes.length} nokta`)}</span>
                </button>
                <div class="branch-body">
                  ${br.nodes.map((n) => `
                    <div class="mm-node">
                      <div style="display:flex; justify-content:space-between; gap:8px; flex-wrap:wrap;">
                        <strong>${esc(n.label)}</strong>
                        <span class="tiny muted">${esc(n.source || '')}</span>
                      </div>
                      <div class="small" style="margin-top:3px;">${esc(n.detail)}</div>
                    </div>
                  `).join('')}
                </div>
              </div>
            `).join('')}
          </div>
        `;
      });
      body.innerHTML = html || '<div class="card muted">Aramanla eşleşen zihin haritası maddesi bulunamadı.</div>';
      body.querySelectorAll('.branch-head').forEach((btn) => {
        btn.addEventListener('click', () => btn.parentElement.classList.toggle('collapsed'));
      });
      return;
    }

    if (viewMode === 'tables') {
      let html = '';
      mods.forEach((m) => {
        (m.comparison_tables || []).forEach((tbl) => {
          const blob = `${tbl.title} ${tbl.subtitle || ''} ${tbl.headers.join(' ')} ${tbl.rows.flat().join(' ')}`;
          if (!matches(blob)) return;
          html += `
            <div class="card">
              <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
                <h3>⚖️ ${esc(tbl.title)}</h3>
                <span class="badge ${m.priority === 'vize_sonrasi' ? 'badge-high' : 'badge-pre'}">Modül ${m.order}</span>
              </div>
              ${tbl.subtitle ? `<div class="small muted">${esc(tbl.subtitle)}</div>` : ''}
              <div class="table-wrap">
                <table>
                  <thead><tr>${tbl.headers.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead>
                  <tbody>${tbl.rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody>
                </table>
              </div>
            </div>
          `;
        });
      });
      body.innerHTML = html || '<div class="card muted">Aramanla eşleşen karşılaştırma tablosu bulunamadı.</div>';
      return;
    }

    const items = [];
    mods.forEach((m) => {
      (m.timeline || []).forEach((tl) => {
        if (matches(`${tl.date} ${tl.title} ${tl.detail}`)) {
          items.push({ ...tl, modOrder: m.order });
        }
      });
    });

    body.innerHTML = `
      <div class="card">
        <h2>📅 Kronolojik Akış (${items.length} dönüm noktası)</h2>
        <div class="timeline-list">
          ${items.map((tl) => `
            <div class="tl-item ${tl.importance === 'high' ? 'high' : ''}">
              <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:6px;">
                <div>
                  <span class="badge ${tl.importance === 'high' ? 'badge-high' : 'badge-accent'}">${esc(tl.date)}</span>
                  <strong style="margin-left:6px;">${esc(tl.title)}</strong>
                </div>
                <span class="tiny muted">Modül ${tl.modOrder} • ${esc(tl.source || '')}</span>
              </div>
              <div class="small" style="margin-top:5px;">${esc(tl.detail)}</div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  return {
    render() {
      ensureShell();
      renderPills();
      renderBody();
    }
  };
}
