/**
 * Konu Testleri ve Gerçek Sınav Simülatörü bileşeni
 */

import { esc, shuffleArray } from '../utils.js';

export function createQuizController(container, ctx) {
  let session = null;
  let timerId = null;

  function stopTimer() {
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
  }

  function pickQuestions(pool, count) {
    const unseen = pool.filter((q) => !ctx.state.seenQIds.includes(q.id));
    const seen = pool.filter((q) => ctx.state.seenQIds.includes(q.id));
    return [...shuffleArray(unseen), ...shuffleArray(seen)].slice(0, count);
  }

  function renderLobby() {
    stopTimer();
    const exam = ctx.course.exam || {};
    const qCount = exam.questionCount || 20;
    const durMin = exam.durationMinutes || 30;

    const historyHtml = ctx.state.examScores.length
      ? 'Son denemelerin: ' + ctx.state.examScores.slice(-3).reverse().map((e) => `${esc(e.date)}: <strong>${e.score}/100</strong> (${e.correct}/${e.total})`).join(' • ')
      : `Henüz deneme çözmedin. İlk ${qCount} soruluk denemeyle seviyeni hemen gör!`;

    container.innerHTML = `
      <div class="grid-2">
        <div class="card" style="border-top:4px solid var(--primary);">
          <span class="badge badge-high">GERÇEK SINAV FORMATI</span>
          <h2 style="margin-top:8px;">⏱️ ${qCount} Soruluk Final Simülatörü</h2>
          <p class="small muted">${durMin} dakikalık geri sayım, 1–${qCount} optik form haritası, 100 üzerinden puanlama ve yanlış analizi. Her denemede görmediğin soruları önceliklendirir.</p>
          <div style="display:grid; gap:8px; margin-top:14px;">
            <button class="btn btn-primary" id="simWeighted" type="button">🎯 Gerçekçi Final Başlat (Vize Sonrası Ağırlıklı)</button>
            <button class="btn btn-accent" id="simPost" type="button">🔥 Sadece Vize Sonrası ${qCount} Soru</button>
            <button class="btn" id="simBalanced" type="button">⚖️ Tüm Modüller Eşit ${qCount} Soru</button>
          </div>
          <div class="small muted" style="margin-top:12px;">${historyHtml}</div>
        </div>

        <div class="card" style="border-top:4px solid var(--accent);">
          <span class="badge badge-accent">ANINDA AÇIKLAMALI PRATİK</span>
          <h2 style="margin-top:8px;">📝 Modül Bazlı Konu Testi</h2>
          <p class="small muted">Her sorudan hemen sonra doğru cevabı, nedenini ve slayt kaynağını gör. Öğrenirken çözmek için ideal.</p>
          <div id="practiceBtnList" style="display:grid; gap:8px; margin-top:14px;"></div>
        </div>
      </div>
    `;

    container.querySelector('#simWeighted').addEventListener('click', () => startExam('weighted'));
    container.querySelector('#simPost').addEventListener('click', () => startExam('post'));
    container.querySelector('#simBalanced').addEventListener('click', () => startExam('balanced'));

    const pList = container.querySelector('#practiceBtnList');
    ctx.modules.forEach((m) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn';
      btn.style.justifyContent = 'space-between';
      btn.innerHTML = `
        <span><strong>Modül ${m.order}:</strong> ${esc(m.title)}</span>
        <span class="badge ${m.priority === 'vize_sonrasi' ? 'badge-high' : 'badge-pre'}">${(m.questions || []).length} soru</span>
      `;
      btn.addEventListener('click', () => startPractice(m.id));
      pList.appendChild(btn);
    });

    if (ctx.state.wrongQIds.length) {
      const wBtn = document.createElement('button');
      wBtn.type = 'button';
      wBtn.className = 'btn btn-primary';
      wBtn.style.justifyContent = 'space-between';
      wBtn.innerHTML = `
        <span>🔁 Sadece Daha Önce Yanlış Yaptıklarım</span>
        <span class="badge" style="background:rgba(255,255,255,0.2); color:#fff;">${ctx.state.wrongQIds.length} soru</span>
      `;
      wBtn.addEventListener('click', () => startPractice('wrong'));
      pList.appendChild(wBtn);
    }
  }

  function startExam(blueprint) {
    const exam = ctx.course.exam || {};
    const qCount = exam.questionCount || 20;
    const durMin = exam.durationMinutes || 30;

    const postMods = ctx.modules.filter((m) => m.priority === 'vize_sonrasi');
    const preMods = ctx.modules.filter((m) => m.priority !== 'vize_sonrasi');
    const tagQs = (m) => (m.questions || []).map((q) => ({ ...q, modOrder: m.order }));

    let picked = [];
    let title = '';

    if (blueprint === 'weighted' && postMods.length && preMods.length) {
      const postPool = postMods.flatMap(tagQs);
      const prePool = preMods.flatMap(tagQs);
      const postTarget = Math.round(qCount * 0.65);
      picked = [...pickQuestions(postPool, postTarget), ...pickQuestions(prePool, qCount - postTarget)];
      title = `Gerçekçi Final Denemesi (${postTarget} Vize Sonrası + ${qCount - postTarget} Vize Öncesi)`;
    } else if (blueprint === 'post' && postMods.length) {
      picked = pickQuestions(postMods.flatMap(tagQs), qCount);
      title = 'Vize Sonrası Odaklı Final Denemesi';
    } else {
      const perMod = Math.max(1, Math.floor(qCount / Math.max(1, ctx.modules.length)));
      ctx.modules.forEach((m) => picked.push(...pickQuestions(tagQs(m), perMod)));
      if (picked.length < qCount) {
        const used = new Set(picked.map((q) => q.id));
        const rest = ctx.modules.flatMap(tagQs).filter((q) => !used.has(q.id));
        picked.push(...pickQuestions(rest, qCount - picked.length));
      }
      title = 'Eşit Dağılımlı Final Denemesi';
    }

    launchSession({ mode: 'exam', title, questions: shuffleArray(picked).slice(0, qCount), secondsLeft: durMin * 60 });
  }

  function startPractice(modId) {
    let pool = [];
    let title = '';
    if (modId === 'wrong') {
      const all = ctx.modules.flatMap((m) => (m.questions || []).map((q) => ({ ...q, modOrder: m.order })));
      pool = all.filter((q) => ctx.state.wrongQIds.includes(q.id));
      title = 'Yanlış Yaptığım Sorular Tekrarı';
    } else {
      const m = ctx.modules.find((x) => x.id === modId);
      if (!m) return;
      pool = (m.questions || []).map((q) => ({ ...q, modOrder: m.order }));
      title = `Modül ${m.order} Konu Testi: ${m.title}`;
    }
    if (!pool.length) return;
    launchSession({ mode: 'practice', title, questions: pool, secondsLeft: 0 });
  }

  function launchSession({ mode, title, questions, secondsLeft }) {
    stopTimer();
    session = {
      mode,
      title,
      questions,
      answers: new Array(questions.length).fill(null),
      index: 0,
      secondsLeft
    };
    renderRunner();

    if (mode === 'exam') {
      timerId = setInterval(() => {
        session.secondsLeft--;
        const tEl = container.querySelector('#qrTimer');
        if (tEl) tEl.textContent = formatClock(session.secondsLeft);
        if (session.secondsLeft <= 0) {
          stopTimer();
          finishSession(true);
        }
      }, 1000);
    }
  }

  function formatClock(s) {
    const clamped = Math.max(0, s);
    return `${String(Math.floor(clamped / 60)).padStart(2, '0')}:${String(clamped % 60).padStart(2, '0')}`;
  }

  function renderRunner() {
    const q = session.questions[session.index];
    const ans = session.answers[session.index];
    const isPractice = session.mode === 'practice';

    container.innerHTML = `
      <div class="card">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
          <div>
            <span class="badge ${isPractice ? 'badge-accent' : 'badge-high'}">${isPractice ? '📝 Anında Açıklamalı Pratik' : '⏱️ Final Simülatörü (Yanlış Götürmez)'}</span>
            <h3 style="margin:4px 0 0;">${esc(session.title)}</h3>
          </div>
          <div style="display:flex; align-items:center; gap:8px;">
            ${!isPractice ? `<span id="qrTimer" class="timer-pill">${formatClock(session.secondsLeft)}</span>` : ''}
            <button class="btn btn-sm" id="qrExit" type="button">✕ Çık</button>
          </div>
        </div>
        <div class="optical-grid" id="qrOptical">
          ${session.questions.map((_, idx) => {
            const cls = ['oq-btn'];
            if (session.answers[idx] !== null) cls.push('answered');
            if (idx === session.index) cls.push('current');
            return `<button class="${cls.join(' ')}" data-idx="${idx}" type="button">${idx + 1}</button>`;
          }).join('')}
        </div>
      </div>

      <div class="card">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:10px; flex-wrap:wrap;">
          <span class="badge badge-accent">Soru ${session.index + 1} / ${session.questions.length}</span>
          <span class="tiny muted">Modül ${q.modOrder} • ${esc(q.topic)}</span>
        </div>
        <div style="font-size:16.5px; font-weight:600; margin-bottom:14px;">${esc(q.question)}</div>
        <div id="qrOptions">
          ${q.options.map((opt, oi) => {
            let cls = 'opt-btn';
            if (isPractice && ans !== null) {
              if (oi === q.correctIndex) cls += ' correct';
              else if (oi === ans) cls += ' wrong';
            } else if (ans === oi) {
              cls += ' selected';
            }
            return `<button class="${cls}" data-opt="${oi}" type="button" ${isPractice && ans !== null ? 'disabled' : ''}>${esc(opt)}</button>`;
          }).join('')}
        </div>
        ${isPractice && ans !== null ? `
          <div class="explain-box" style="border-left-color:${ans === q.correctIndex ? 'var(--success)' : 'var(--danger)'};">
            <strong>${ans === q.correctIndex ? '✅ Doğru!' : '❌ Yanlış!'}</strong> ${esc(q.explanation)}
            <div class="tiny muted" style="margin-top:4px;">Kaynak: ${esc(q.source || '')}</div>
          </div>
        ` : ''}
        <div style="display:flex; justify-content:space-between; align-items:center; margin-top:16px; flex-wrap:wrap; gap:8px;">
          <button class="btn" id="qrPrev" type="button" ${session.index === 0 ? 'disabled' : ''}>◀ Önceki</button>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button class="btn btn-primary" id="qrFinish" type="button">${isPractice ? '📊 Pratiği Bitir' : '📋 Sınavı Bitir'}</button>
            <button class="btn btn-accent" id="qrNext" type="button" ${session.index === session.questions.length - 1 ? 'disabled' : ''}>Sonraki ▶</button>
          </div>
        </div>
      </div>
    `;

    container.querySelector('#qrExit').addEventListener('click', renderLobby);
    container.querySelectorAll('#qrOptical .oq-btn').forEach((b) => {
      b.addEventListener('click', () => { session.index = Number(b.dataset.idx); renderRunner(); });
    });
    container.querySelectorAll('#qrOptions .opt-btn').forEach((b) => {
      b.addEventListener('click', () => selectOption(Number(b.dataset.opt)));
    });
    container.querySelector('#qrPrev').addEventListener('click', () => { session.index--; renderRunner(); });
    container.querySelector('#qrNext').addEventListener('click', () => { session.index++; renderRunner(); });
    container.querySelector('#qrFinish').addEventListener('click', () => finishSession(false));
  }

  function selectOption(optIdx) {
    const q = session.questions[session.index];
    session.answers[session.index] = optIdx;
    if (!ctx.state.seenQIds.includes(q.id)) ctx.state.seenQIds.push(q.id);
    if (session.mode === 'practice') {
      if (optIdx !== q.correctIndex) {
        if (!ctx.state.wrongQIds.includes(q.id)) ctx.state.wrongQIds.push(q.id);
      } else {
        ctx.state.wrongQIds = ctx.state.wrongQIds.filter((id) => id !== q.id);
      }
      ctx.onSave();
    }
    renderRunner();
  }

  function finishSession(autoTimeout) {
    if (!autoTimeout && session.mode === 'exam') {
      const blanks = session.answers.filter((a) => a === null).length;
      if (blanks > 0 && !confirm(`${blanks} boş sorun var! Gerçek sınavda yanlış doğruyu götürmüyor. Yine de bitirmek istiyor musun?`)) return;
    }
    stopTimer();

    let correct = 0;
    const wrongQs = [];
    const modStats = {};

    session.questions.forEach((q, idx) => {
      const a = session.answers[idx];
      if (!modStats[q.modOrder]) modStats[q.modOrder] = { ok: 0, total: 0 };
      modStats[q.modOrder].total++;
      if (!ctx.state.seenQIds.includes(q.id)) ctx.state.seenQIds.push(q.id);
      if (a === q.correctIndex) {
        correct++;
        modStats[q.modOrder].ok++;
        ctx.state.wrongQIds = ctx.state.wrongQIds.filter((id) => id !== q.id);
      } else {
        wrongQs.push(q);
        if (!ctx.state.wrongQIds.includes(q.id)) ctx.state.wrongQIds.push(q.id);
      }
    });

    const total = session.questions.length;
    const score = Math.round((correct / total) * 100);
    if (session.mode === 'exam') {
      ctx.state.examScores.push({
        date: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
        score,
        correct,
        total
      });
    }
    ctx.onSave();
    ctx.onDashboardSync();

    const breakdownHtml = Object.keys(modStats).sort().map((mo) => {
      const st = modStats[mo];
      const p = Math.round((st.ok / st.total) * 100);
      return `
        <div style="margin-bottom:8px;">
          <div style="display:flex; justify-content:space-between;" class="small"><strong>Modül ${mo}</strong><span>${st.ok}/${st.total} (%${p})</span></div>
          <div class="progress-track"><div class="progress-fill" style="width:${p}%"></div></div>
        </div>
      `;
    }).join('');

    const reviewHtml = session.questions.map((q, idx) => {
      const chosen = session.answers[idx];
      const ok = chosen === q.correctIndex;
      return `
        <div class="card js-rev-card" style="border-left:4px solid ${ok ? 'var(--success)' : 'var(--danger)'};" data-ok="${ok}">
          <div style="display:flex; justify-content:space-between; gap:8px; flex-wrap:wrap;">
            <strong>${idx + 1}. ${esc(q.question)}</strong>
            <span class="badge ${ok ? 'badge-ok' : 'badge-high'}">${ok ? '✅ Doğru' : (chosen === null ? '⚪ Boş' : '❌ Yanlış')}</span>
          </div>
          <div class="small" style="margin-top:8px;">
            ${!ok && chosen !== null ? `<div style="color:var(--danger);">Senin cevabın: ${esc(q.options[chosen])}</div>` : ''}
            <div style="color:var(--success); font-weight:600;">Doğru cevap: ${esc(q.options[q.correctIndex])}</div>
            <div class="muted" style="margin-top:4px;">${esc(q.explanation)} <em>(${esc(q.source || '')})</em></div>
          </div>
        </div>
      `;
    }).join('');

    container.innerHTML = `
      <div class="card">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
          <div>
            <span class="badge ${score >= 70 ? 'badge-ok' : 'badge-high'}">${score >= 85 ? '🏆 HARİKA SONUÇ!' : score >= 70 ? '👍 GEÇER DÜZEY — AZ EKSİK VAR' : '🔥 YANLIŞLARA ODAKLAN'}</span>
            <h2 style="margin-top:6px; font-size:24px;">Puanın: ${score} / 100 <span class="small muted">(${correct} doğru, ${total - correct} yanlış/boş)</span></h2>
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            ${wrongQs.length ? `<button class="btn btn-primary" id="resRetryWrong" type="button">🔁 Yanlışları Tekrar Çöz (${wrongQs.length})</button>` : ''}
            <button class="btn btn-accent" id="resNewExam" type="button">🆕 Yeni Deneme</button>
            <button class="btn" id="resBack" type="button">← Test Menüsü</button>
          </div>
        </div>
        <div style="margin-top:14px;">${breakdownHtml}</div>
      </div>
      <div class="pill-bar">
        <button class="pill active" data-rf="all" type="button">Tüm Sorular (${total})</button>
        <button class="pill" data-rf="wrong" type="button">Sadece Yanlış/Boş (${wrongQs.length})</button>
      </div>
      <div>${reviewHtml}</div>
    `;

    container.querySelector('#resBack').addEventListener('click', renderLobby);
    container.querySelector('#resNewExam').addEventListener('click', () => startExam('weighted'));
    const rw = container.querySelector('#resRetryWrong');
    if (rw) {
      rw.addEventListener('click', () => launchSession({ mode: 'practice', title: 'Yanlış Soruların Tekrarı', questions: wrongQs, secondsLeft: 0 }));
    }
    container.querySelectorAll('[data-rf]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.rf;
        container.querySelectorAll('[data-rf]').forEach((b) => b.classList.toggle('active', b === btn));
        container.querySelectorAll('.js-rev-card').forEach((card) => {
          card.style.display = mode === 'wrong' && card.dataset.ok === 'true' ? 'none' : 'block';
        });
      });
    });
  }

  return {
    render: renderLobby,
    startExam,
    startPractice
  };
}
