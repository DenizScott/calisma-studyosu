/**
 * Çalışma Rotam (Dashboard) bileşeni
 */

import { esc, formatDuration } from '../utils.js';

export function renderDashboard(container, ctx) {
  const {
    course, modules, state,
    onNavigate, onSave, onReset,
    onStartExam, onStartPractice,
    onSelectEpisode, onSelectVideo, onSelectFcMod
  } = ctx;

  const totalPodSec = modules.reduce((acc, m) => acc + (m.duration_sec || 0), 0);
  const totalVidSec = modules.reduce((acc, m) => acc + (m.video?.video_duration_sec || 0), 0);
  const allFc = modules.flatMap((m) => m.flashcards || []);
  const allQ = modules.flatMap((m) => m.questions || []);
  const best = state.examScores.length
    ? `${Math.max(...state.examScores.map((e) => e.score))} / 100`
    : 'Henüz yok';

  const exam = course.exam || {};
  const orderedMods = [...modules].sort(
    (a, b) => (b.priority === 'vize_sonrasi') - (a.priority === 'vize_sonrasi') || a.order - b.order
  );

  container.innerHTML = `
    <div class="card exam-banner">
      <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:12px;">
        <div style="max-width:680px;">
          <span class="badge" style="background:rgba(255,255,255,0.2); color:#fff;">${esc(exam.label || course.periodLabel || 'SINAV')}</span>
          <h2 style="margin-top:8px; font-size:21px;">${esc(exam.dateText || course.title)}</h2>
          <p class="muted small" style="margin:4px 0 0;">${esc(exam.note || '')}</p>
        </div>
        <button class="btn" id="dashStartExamBtn" type="button" style="background:#fff; color:#991b1b; border:none;">
          ⏱️ Hemen ${exam.questionCount || 20} Soruluk Deneme Çöz
        </button>
      </div>
      <div class="grid-4" style="margin-top:14px;">
        <div class="stat-box"><div class="stat-val">${esc(formatDuration(totalVidSec))}</div><div class="stat-lbl">${modules.filter(m => m.video).length} Uzun Çalışma Videosu</div></div>
        <div class="stat-box"><div class="stat-val">${esc(formatDuration(totalPodSec))}</div><div class="stat-lbl">${modules.length} Uzun Podcast</div></div>
        <div class="stat-box"><div class="stat-val">${allFc.length} / ${allQ.length}</div><div class="stat-lbl">Kart &amp; 5 Şıklı Soru</div></div>
        <div class="stat-box"><div class="stat-val">${esc(best)}</div><div class="stat-lbl">En İyi Denemen</div></div>
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <h2>🧭 Adım Adım Çalışma Rotası</h2>
        <p class="muted small" style="margin-top:0;">En yüksek verim için adımları sırayla tamamla; ilerlemen cihazında saklanır.</p>
        <div id="dashChecklist"></div>
        <div style="display:flex; justify-content:space-between; align-items:center; margin-top:10px; gap:8px; flex-wrap:wrap;">
          <span class="tiny muted">Veriler yalnızca kendi tarayıcında tutulur.</span>
          <button class="btn btn-sm" id="dashResetBtn" type="button">İlerlemeyi Sıfırla</button>
        </div>
      </div>

      <div class="card">
        <h2>📚 Modüller &amp; Hakimiyetin</h2>
        <div id="dashModules"></div>
      </div>
    </div>
  `;

  container.querySelector('#dashStartExamBtn').addEventListener('click', () => {
    onNavigate('quiz');
    onStartExam('weighted');
  });

  container.querySelector('#dashResetBtn').addEventListener('click', onReset);

  const clWrap = container.querySelector('#dashChecklist');
  (course.roadmap || []).forEach((step) => {
    const done = !!state.checklist[step.id];
    const row = document.createElement('div');
    row.className = 'check-item' + (done ? ' done' : '');
    row.innerHTML = `
      <input type="checkbox" ${done ? 'checked' : ''} aria-label="${esc(step.title)}">
      <div style="flex:1;">
        <div class="check-title" style="font-weight:600; font-size:13.5px;">${esc(step.title)}</div>
        <div class="tiny muted">${esc(step.sub || '')}</div>
      </div>
      <button class="btn btn-sm" type="button">Git →</button>
    `;
    row.querySelector('input').addEventListener('change', (e) => {
      state.checklist[step.id] = e.target.checked;
      onSave();
      renderDashboard(container, ctx);
    });
    row.querySelector('button').addEventListener('click', () => {
      if (step.targetTab) onNavigate(step.targetTab);
      if (step.targetTab === 'podcast' && step.targetModule) onSelectEpisode(step.targetModule);
      if (step.targetTab === 'video' && step.targetModule) onSelectVideo(step.targetModule);
    });
    clWrap.appendChild(row);
  });

  const modWrap = container.querySelector('#dashModules');
  orderedMods.forEach((m) => {
    const fcs = m.flashcards || [];
    const knownCount = fcs.filter((f) => state.fcKnown[f.id]).length;
    const mediaDone = (state.listened[m.id] || state.watched[m.id]) ? 1 : 0;
    const pct = Math.round(((knownCount / Math.max(1, fcs.length)) * 0.65 + mediaDone * 0.35) * 100);
    const badge = m.priority === 'vize_sonrasi'
      ? '<span class="badge badge-high">🔴 Vize Sonrası • Öncelikli</span>'
      : '<span class="badge badge-pre">🟡 Vize Öncesi • Tekrar</span>';

    const box = document.createElement('div');
    box.className = 'mod-box';
    box.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
        ${badge}
        <span class="tiny muted">🎬 ${esc(m.video?.video_duration_label || '--')} • 🎧 ${esc(m.duration_label)} • 📝 ${(m.questions || []).length} soru</span>
      </div>
      <div style="font-weight:700; margin-top:6px;">Modül ${m.order}: ${esc(m.title)}</div>
      <div class="progress-track" style="margin:8px 0;"><div class="progress-fill" style="width:${pct}%"></div></div>
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
        <span class="tiny muted">Hakimiyet: <strong>%${pct}</strong> (${knownCount}/${fcs.length} kart)</span>
        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          ${m.video ? `<button class="btn btn-sm btn-accent js-vid" type="button">🎬 İzle</button>` : ''}
          <button class="btn btn-sm js-listen" type="button">🎧 Dinle</button>
          <button class="btn btn-sm js-fc" type="button">🃏 Kart</button>
          <button class="btn btn-sm btn-primary js-quiz" type="button">📝 Test</button>
        </div>
      </div>
    `;
    const vidBtn = box.querySelector('.js-vid');
    if (vidBtn) vidBtn.addEventListener('click', () => { onNavigate('video'); onSelectVideo(m.id); });
    box.querySelector('.js-listen').addEventListener('click', () => { onNavigate('podcast'); onSelectEpisode(m.id); });
    box.querySelector('.js-fc').addEventListener('click', () => { onNavigate('flashcards'); onSelectFcMod(m.id); });
    box.querySelector('.js-quiz').addEventListener('click', () => { onNavigate('quiz'); onStartPractice(m.id); });
    modWrap.appendChild(box);
  });
}
