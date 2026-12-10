/**
 * Uzun Çalışma Videoları Stüdyosu (NotebookLM Video Overview Tarzı)
 * 720p HD MP4 oynatıcı, Türkçe WebVTT altyazı, hız kontrolü (1x–2x) ve canlı Slayt/Bölüm Atlama.
 */

import { esc } from '../utils.js';

export function createVideoController(container, ctx) {
  const videoMods = ctx.modules.filter((m) => m.video && m.video.video_file);
  let currentModId = (videoMods.find((m) => m.priority === 'vize_sonrasi') || videoMods[0])?.id;
  let currentSpeed = 1.25;
  let initialized = false;

  function ensureShell() {
    if (initialized) return;
    initialized = true;
    if (!videoMods.length) {
      container.innerHTML = `<div class="card muted">Bu dönem için henüz çalışma videosu eklenmedi.</div>`;
      return;
    }

    container.innerHTML = `
      <div class="podcast-layout">
        <div>
          <div class="card" style="padding:14px;">
            <h3>🎬 Uzun Çalışma Videoları</h3>
            <p class="tiny muted" style="margin-top:0;">Görsel slaytlar, zaman çizelgeleri, karşılaştırma tabloları ve iki sesli detaylı anlatım. Altyazı (CC) desteklidir.</p>
            <div id="vidEpisodeList"></div>
          </div>
        </div>
        <div>
          <div class="card">
            <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:10px; margin-bottom:10px;">
              <div>
                <span id="vidBadge" class="badge badge-high"></span>
                <h2 id="vidTitle" style="margin-top:6px;"></h2>
                <div id="vidSubtitle" class="small muted"></div>
              </div>
              <div style="display:flex; gap:6px; flex-wrap:wrap;">
                <button class="btn btn-sm" id="vidWatchedBtn" type="button"></button>
                <a class="btn btn-sm" id="vidDownloadLink" download style="text-decoration:none;">⬇️ İndir</a>
              </div>
            </div>

            <div class="video-frame-wrap">
              <video id="vidEl" controls playsinline preload="metadata" crossorigin="anonymous"></video>
            </div>

            <div class="audio-controls">
              <button class="btn btn-sm" id="vidBack15" type="button">⏪ -15 sn</button>
              <button class="btn btn-sm" id="vidFwd15" type="button">+15 sn ⏩</button>
              <span class="small muted" style="margin-left:4px;">Hız:</span>
              ${[1, 1.25, 1.5, 1.75, 2].map((s) => `<button class="btn btn-sm vid-speed" data-speed="${s}" type="button">${s}x</button>`).join('')}
            </div>
          </div>

          <div class="card">
            <h3>📑 Slayt &amp; Bölüm Atlama (Tıkla, Direkt O Konuya Geç)</h3>
            <div id="vidChapterList" class="chapter-grid"></div>
          </div>
        </div>
      </div>
    `;

    const videoEl = container.querySelector('#vidEl');
    container.querySelector('#vidBack15').addEventListener('click', () => {
      videoEl.currentTime = Math.max(0, videoEl.currentTime - 15);
    });
    container.querySelector('#vidFwd15').addEventListener('click', () => {
      videoEl.currentTime = Math.min(videoEl.duration || 0, videoEl.currentTime + 15);
    });
    container.querySelectorAll('.vid-speed').forEach((btn) => {
      btn.addEventListener('click', () => {
        currentSpeed = parseFloat(btn.dataset.speed);
        videoEl.playbackRate = currentSpeed;
        syncSpeedButtons();
      });
    });
    container.querySelector('#vidWatchedBtn').addEventListener('click', () => {
      ctx.state.watched[currentModId] = !ctx.state.watched[currentModId];
      ctx.onSave();
      syncWatchedBtn();
      renderList();
      ctx.onDashboardSync();
    });
    videoEl.addEventListener('ended', () => {
      ctx.state.watched[currentModId] = true;
      ctx.onSave();
      syncWatchedBtn();
      renderList();
      ctx.onDashboardSync();
    });
    videoEl.addEventListener('timeupdate', highlightActiveChapter);
  }

  function syncSpeedButtons() {
    container.querySelectorAll('.vid-speed').forEach((b) => {
      b.classList.toggle('btn-primary', Math.abs(parseFloat(b.dataset.speed) - currentSpeed) < 0.01);
    });
  }

  function syncWatchedBtn() {
    const done = !!ctx.state.watched[currentModId];
    const btn = container.querySelector('#vidWatchedBtn');
    if (!btn) return;
    btn.textContent = done ? '✅ İzlendi' : '✓ İzlendi İşaretle';
    btn.className = 'btn btn-sm' + (done ? ' btn-ok' : '');
  }

  function renderList() {
    const el = container.querySelector('#vidEpisodeList');
    if (!el) return;
    el.innerHTML = '';
    videoMods.forEach((m) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ep-item' + (m.id === currentModId ? ' active' : '');
      const watched = ctx.state.watched[m.id] ? ' <span class="badge badge-ok">✓ İzlendi</span>' : '';
      const prio = m.priority === 'vize_sonrasi'
        ? '<span class="badge badge-high">Öncelikli</span>'
        : '<span class="badge badge-pre">Vize Öncesi</span>';
      btn.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:4px;">
          <div>${prio}${watched}</div>
          <span class="tiny muted"><strong>${esc(m.video.video_duration_label || '--:--')}</strong></span>
        </div>
        <div style="font-weight:700; font-size:13.5px;">${esc(m.video.video_title || m.title)}</div>
        <div class="tiny muted" style="margin-top:3px;">${(m.video.chapters || []).length} görsel slayt</div>
      `;
      btn.addEventListener('click', () => selectVideo(m.id));
      el.appendChild(btn);
    });
  }

  function highlightActiveChapter() {
    const videoEl = container.querySelector('#vidEl');
    if (!videoEl) return;
    const t = videoEl.currentTime || 0;
    const btns = Array.from(container.querySelectorAll('#vidChapterList .chap-btn'));
    let activeIdx = 0;
    btns.forEach((b, idx) => {
      if (t >= parseFloat(b.dataset.start) - 0.3) activeIdx = idx;
    });
    btns.forEach((b, idx) => b.classList.toggle('active', idx === activeIdx));
  }

  function selectVideo(modId) {
    ensureShell();
    if (!videoMods.length) return;
    currentModId = modId && videoMods.some((x) => x.id === modId) ? modId : currentModId;
    const m = videoMods.find((x) => x.id === currentModId) || videoMods[0];
    const v = m.video;

    const badge = container.querySelector('#vidBadge');
    badge.className = 'badge ' + (m.priority === 'vize_sonrasi' ? 'badge-high' : 'badge-pre');
    badge.textContent = m.priority === 'vize_sonrasi' ? '🔴 Vize Sonrası • Yüksek Ağırlık' : '🟡 Vize Öncesi • Temel Tekrar';
    container.querySelector('#vidTitle').textContent = v.video_title || m.title;
    container.querySelector('#vidSubtitle').textContent = `${m.subtitle} • Süre: ${v.video_duration_label} • ${(v.chapters || []).length} Görsel Slayt`;

    const dl = container.querySelector('#vidDownloadLink');
    dl.href = v.video_file;

    const videoEl = container.querySelector('#vidEl');
    if (videoEl.getAttribute('data-src') !== v.video_file) {
      videoEl.setAttribute('data-src', v.video_file);
      videoEl.innerHTML = `
        <source src="${esc(v.video_file)}" type="video/mp4">
        ${v.vtt_file ? `<track kind="subtitles" srclang="tr" label="Türkçe Altyazı" src="${esc(v.vtt_file)}">` : ''}
      `;
      videoEl.load();
    }
    videoEl.playbackRate = currentSpeed;
    syncSpeedButtons();
    syncWatchedBtn();

    const chList = container.querySelector('#vidChapterList');
    chList.innerHTML = '';
    (v.chapters || []).forEach((ch) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chap-btn';
      btn.dataset.start = String(ch.start_sec);
      btn.innerHTML = `
        <span class="chap-time">${esc(ch.time_label)}</span>
        <span class="chap-title">${ch.index}. ${esc(ch.title)}</span>
      `;
      btn.addEventListener('click', () => {
        videoEl.currentTime = ch.start_sec;
        videoEl.playbackRate = currentSpeed;
        videoEl.play().catch(() => {});
        highlightActiveChapter();
      });
      chList.appendChild(btn);
    });

    renderList();
    highlightActiveChapter();
  }

  return {
    render: () => selectVideo(currentModId),
    selectVideo
  };
}
