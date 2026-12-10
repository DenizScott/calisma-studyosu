/**
 * Podcast Stüdyosu bileşeni
 * Mobil kilit ekranı ve kulaklık kontrolleri için MediaSession API desteklidir.
 */

import { esc } from '../utils.js';

export function createPodcastController(container, ctx) {
  let currentEpId = (ctx.modules.find((m) => m.priority === 'vize_sonrasi') || ctx.modules[0])?.id;
  let currentSpeed = 1.25;
  let transcriptVisible = true;
  let initialized = false;

  function ensureShell() {
    if (initialized) return;
    initialized = true;
    container.innerHTML = `
      <div class="podcast-layout">
        <div>
          <div class="card" style="padding:14px;">
            <h3>🎧 Sesli Özet Bölümleri</h3>
            <p class="tiny muted" style="margin-top:0;">İki sesli (Ahmet &amp; Emel) özet. Mobilde kilit ekranından da kontrol edebilirsin; <strong>1.25x–1.5x</strong> hız önerilir.</p>
            <div id="podEpisodeList"></div>
          </div>
        </div>
        <div>
          <div class="card">
            <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:10px;">
              <div>
                <span id="podBadge" class="badge badge-high"></span>
                <h2 id="podTitle" style="margin-top:6px;"></h2>
                <div id="podSubtitle" class="small muted"></div>
              </div>
              <button class="btn btn-sm" id="podListenedBtn" type="button"></button>
            </div>
            <audio id="podAudio" controls preload="metadata"></audio>
            <div class="audio-controls">
              <button class="btn btn-sm" id="podBack15" type="button">⏪ -15 sn</button>
              <button class="btn btn-sm" id="podFwd15" type="button">+15 sn ⏩</button>
              <span class="small muted" style="margin-left:4px;">Hız:</span>
              ${[1, 1.25, 1.5, 1.75, 2].map((s) => `<button class="btn btn-sm pod-speed" data-speed="${s}" type="button">${s}x</button>`).join('')}
              <button class="btn btn-sm" id="podToggleTr" type="button" style="margin-left:auto;">📄 Metni Gizle/Göster</button>
            </div>
          </div>

          <div class="card">
            <h3>⚡ Dinlerken Aklında Tut (Kilit Tuzaklar)</h3>
            <div id="podCheatMini"></div>
          </div>

          <div class="card" id="podTrCard">
            <h3>💬 Bölüm Konuşma Metni (Ahmet &amp; Emel)</h3>
            <div id="podTrBody"></div>
          </div>
        </div>
      </div>
    `;

    const audio = container.querySelector('#podAudio');
    container.querySelector('#podBack15').addEventListener('click', () => {
      audio.currentTime = Math.max(0, audio.currentTime - 15);
    });
    container.querySelector('#podFwd15').addEventListener('click', () => {
      audio.currentTime = Math.min(audio.duration || 0, audio.currentTime + 15);
    });
    container.querySelectorAll('.pod-speed').forEach((btn) => {
      btn.addEventListener('click', () => {
        currentSpeed = parseFloat(btn.dataset.speed);
        audio.playbackRate = currentSpeed;
        syncSpeedButtons();
      });
    });
    container.querySelector('#podToggleTr').addEventListener('click', () => {
      transcriptVisible = !transcriptVisible;
      container.querySelector('#podTrCard').style.display = transcriptVisible ? 'block' : 'none';
    });
    container.querySelector('#podListenedBtn').addEventListener('click', () => {
      ctx.state.listened[currentEpId] = !ctx.state.listened[currentEpId];
      ctx.onSave();
      syncListenedBtn();
      renderList();
      ctx.onDashboardSync();
    });
    audio.addEventListener('ended', () => {
      ctx.state.listened[currentEpId] = true;
      ctx.onSave();
      syncListenedBtn();
      renderList();
      ctx.onDashboardSync();
    });
  }

  function syncSpeedButtons() {
    container.querySelectorAll('.pod-speed').forEach((b) => {
      b.classList.toggle('btn-primary', Math.abs(parseFloat(b.dataset.speed) - currentSpeed) < 0.01);
    });
  }

  function syncListenedBtn() {
    const done = !!ctx.state.listened[currentEpId];
    const btn = container.querySelector('#podListenedBtn');
    btn.textContent = done ? '✅ Dinlendi' : '✓ Dinlendi İşaretle';
    btn.className = 'btn btn-sm' + (done ? ' btn-ok' : '');
  }

  function renderList() {
    const el = container.querySelector('#podEpisodeList');
    el.innerHTML = '';
    ctx.modules.forEach((m) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ep-item' + (m.id === currentEpId ? ' active' : '');
      const listened = ctx.state.listened[m.id] ? ' <span class="badge badge-ok">✓ Dinlendi</span>' : '';
      const prio = m.priority === 'vize_sonrasi'
        ? '<span class="badge badge-high">Öncelikli</span>'
        : '<span class="badge badge-pre">Vize Öncesi</span>';
      btn.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:4px;">
          <div>${prio}${listened}</div>
          <span class="tiny muted"><strong>${esc(m.duration_label)}</strong></span>
        </div>
        <div style="font-weight:700; font-size:13.5px;">${esc(m.podcast_title)}</div>
      `;
      btn.addEventListener('click', () => selectEpisode(m.id));
      el.appendChild(btn);
    });
  }

  function setupMediaSession(m, audio) {
    if (!('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: m.podcast_title,
        artist: 'Ahmet & Emel • Çalışma Stüdyosu',
        album: ctx.course.code + ' — ' + ctx.course.title
      });
      navigator.mediaSession.setActionHandler('seekbackward', () => {
        audio.currentTime = Math.max(0, audio.currentTime - 15);
      });
      navigator.mediaSession.setActionHandler('seekforward', () => {
        audio.currentTime = Math.min(audio.duration || 0, audio.currentTime + 15);
      });
    } catch {}
  }

  function selectEpisode(modId) {
    ensureShell();
    currentEpId = modId || currentEpId;
    const m = ctx.modules.find((x) => x.id === currentEpId) || ctx.modules[0];
    if (!m) return;

    const badge = container.querySelector('#podBadge');
    badge.className = 'badge ' + (m.priority === 'vize_sonrasi' ? 'badge-high' : 'badge-pre');
    badge.textContent = m.priority === 'vize_sonrasi' ? '🔴 Vize Sonrası • Yüksek Ağırlık' : '🟡 Vize Öncesi • Temel Tekrar';
    container.querySelector('#podTitle').textContent = m.podcast_title;
    container.querySelector('#podSubtitle').textContent = `${m.subtitle} • Süre: ${m.duration_label}`;

    const audio = container.querySelector('#podAudio');
    if (audio.getAttribute('src') !== m.audio_file) {
      audio.setAttribute('src', m.audio_file);
      audio.load();
    }
    audio.playbackRate = currentSpeed;
    setupMediaSession(m, audio);
    syncSpeedButtons();
    syncListenedBtn();

    container.querySelector('#podCheatMini').innerHTML = (m.key_cheat_points || []).slice(0, 6).map((cp) => `
      <div class="cheat-item">
        <strong>${esc(cp.label)}:</strong> ${esc(cp.text)}
        ${cp.trap ? `<div class="trap-box">⚠️ Tuzak: ${esc(cp.trap)}</div>` : ''}
      </div>
    `).join('');

    container.querySelector('#podTrBody').innerHTML = (m.podcast_script || []).map((t) => `
      <div class="dialogue-turn ${t.speaker === 'Emel' ? 'emel' : ''}">
        <div class="speaker-tag ${t.speaker === 'Emel' ? 'speaker-emel' : 'speaker-ahmet'}">${esc(t.speaker)}</div>
        <div>${esc(t.text)}</div>
      </div>
    `).join('');

    renderList();
  }

  return {
    render: () => selectEpisode(currentEpId),
    selectEpisode
  };
}
