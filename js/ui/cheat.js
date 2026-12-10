/**
 * Sınav Sabahı 10 Dakikalık Hızlı Özet bileşeni
 */

import { esc } from '../utils.js';

export function renderCheatSheet(container, ctx) {
  container.innerHTML = `
    <div class="card no-print" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
      <div>
        <h2 style="margin:0;">⚡ Sınav Sabahı 10 Dakikalık Hızlı Özet</h2>
        <div class="small muted">Sınavdan önce yalnızca buraya göz atman tüm kilit tarihleri, antlaşmaları ve tuzakları tazeler.</div>
      </div>
      <button class="btn btn-primary" id="printCheatBtn" type="button">🖨️ Yazdır / PDF Kaydet</button>
    </div>
    ${ctx.modules.map((m) => `
      <div class="card">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
          <h2 style="margin:0;">Modül ${m.order}: ${esc(m.title)}</h2>
          <span class="badge ${m.priority === 'vize_sonrasi' ? 'badge-high' : 'badge-pre'}">${m.priority === 'vize_sonrasi' ? '🔴 Vize Sonrası • Yüksek Ağırlık' : '🟡 Vize Öncesi'}</span>
        </div>
        ${(m.key_cheat_points || []).map((cp) => `
          <div class="cheat-item">
            <strong>${esc(cp.label)}:</strong> ${esc(cp.text)}
            ${cp.trap ? `<div class="trap-box">⚠️ Tuzak: ${esc(cp.trap)}</div>` : ''}
          </div>
        `).join('')}
        ${(m.comparison_tables || []).map((tbl) => `
          <h3 style="margin-top:14px;">⚖️ ${esc(tbl.title)}</h3>
          <div class="table-wrap">
            <table>
              <thead><tr>${tbl.headers.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead>
              <tbody>${tbl.rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody>
            </table>
          </div>
        `).join('')}
      </div>
    `).join('')}
  `;

  container.querySelector('#printCheatBtn').addEventListener('click', () => window.print());
}
