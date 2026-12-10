/**
 * Uygulama giriş noktası v2.1:
 *   0) Giriş Ekranı ("Kim Çalışıyor?") -> Kullanıcı profili seç veya oluştur (herkesin ilerlemesi ayrı!)
 *   1) #home -> Ana Dersler Portalı (örn. TAR 2002 Atatürk İlkeleri ve İnkılap Tarihi)
 *   2) #<courseId> -> Ders içi Dönem Seçimi (örn. Final Dönemi / Vize Dönemi)
 *   3) #<courseId>/<periodId> -> Dönem Çalışma Stüdyosu (Rota, Video, Podcast, Harita, Kart, Sınav, Özet)
 */

import { loadManifest, loadPeriodBundle } from './dataLoader.js';
import {
  getTheme,
  setTheme,
  getActiveProfile,
  clearActiveProfile,
  loadCourseState,
  saveCourseState,
  resetCourseState
} from './storage.js';
import { renderProfileGate } from './ui/profiles.js';
import { renderCoursesHome, renderPeriodPicker } from './ui/home.js';
import { renderDashboard } from './ui/dashboard.js';
import { createVideoController } from './ui/video.js';
import { createPodcastController } from './ui/podcast.js';
import { createMindmapController } from './ui/mindmap.js';
import { createFlashcardsController } from './ui/flashcards.js';
import { createQuizController } from './ui/quiz.js';
import { renderCheatSheet } from './ui/cheat.js';

let manifest = null;
let currentCourseId = null;
let currentPeriodId = null;
let activeTab = 'dashboard';
let controllers = {};

// Tema
let currentTheme = getTheme();
setTheme(currentTheme);
document.getElementById('themeToggle').addEventListener('click', () => {
  currentTheme = currentTheme === 'dark' ? 'light' : 'dark';
  setTheme(currentTheme);
});

document.getElementById('brandHomeTrigger').addEventListener('click', () => {
  if (!getActiveProfile()) return;
  navigateTo('#home');
});

document.getElementById('switchUserBtn').addEventListener('click', () => {
  clearActiveProfile();
  showProfileGate();
});

function navigateTo(hash) {
  if (window.location.hash !== hash) {
    window.location.hash = hash;
  } else {
    handleRoute();
  }
}

function stopActiveMedia() {
  document.querySelectorAll('audio, video').forEach((el) => {
    try { el.pause(); } catch {}
  });
}

function switchTab(tabId) {
  activeTab = tabId;
  document.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === tabId);
  });
  document.querySelectorAll('.panel').forEach((panel) => {
    panel.classList.toggle('active', panel.id === `panel-${tabId}`);
  });
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

document.querySelectorAll('[data-tab]').forEach((btn) => {
  btn.addEventListener('click', () => switchTab(btn.dataset.tab));
});

function syncUserPill() {
  const btn = document.getElementById('switchUserBtn');
  const prof = getActiveProfile();
  if (!prof) {
    btn.style.display = 'none';
    return;
  }
  btn.style.display = 'inline-flex';
  btn.textContent = `${prof.avatar} ${prof.name} ▾`;
}

function renderTopCourseBar(show = true) {
  const bar = document.getElementById('courseNavBar');
  if (!show) {
    bar.style.display = 'none';
    bar.innerHTML = '';
    return;
  }
  bar.style.display = 'flex';
  bar.innerHTML = '';

  const homeBtn = document.createElement('button');
  homeBtn.type = 'button';
  homeBtn.className = 'course-tab' + (!currentCourseId ? ' active' : '');
  homeBtn.textContent = '🏠 Tüm Dersler';
  homeBtn.addEventListener('click', () => navigateTo('#home'));
  bar.appendChild(homeBtn);

  (manifest.courses || []).forEach((c) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'course-tab' + (currentCourseId === c.id ? ' active' : '');
    btn.textContent = `${c.icon || '📚'} ${c.fullTitle || `${c.code} ${c.name}`}`;
    btn.addEventListener('click', () => navigateTo(`#${c.id}`));
    bar.appendChild(btn);
  });
}

function renderPeriodBar(course) {
  const bar = document.getElementById('periodNavBar');
  if (!course) {
    bar.style.display = 'none';
    bar.innerHTML = '';
    return;
  }
  bar.style.display = 'flex';
  bar.innerHTML = `<span class="period-lbl">Dönem:</span>`;
  (course.periods || []).forEach((p) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'period-tab' + (currentPeriodId === p.id ? ' active' : '');
    btn.textContent = p.label;
    btn.addEventListener('click', () => navigateTo(`#${course.id}/${p.id}`));
    bar.appendChild(btn);
  });
}

function setStudioChromeVisible(visible) {
  document.getElementById('desktopTabs').style.display = visible ? 'flex' : 'none';
  document.getElementById('globalMasteryBadge').style.display = visible ? 'inline-flex' : 'none';
  const mob = document.getElementById('mobileTabs');
  mob.classList.toggle('visible', visible);
  if (!visible) mob.style.display = 'none';
  else mob.style.display = '';
}

function updateGlobalBadge(modules, state) {
  const allFc = modules.flatMap((m) => m.flashcards || []);
  const known = allFc.filter((f) => state.fcKnown[f.id]).length;
  const mediaCount = modules.filter((m) => state.listened[m.id] || state.watched[m.id]).length;
  const pct = Math.round(((known / Math.max(1, allFc.length)) * 0.65 + (mediaCount / Math.max(1, modules.length)) * 0.35) * 100);
  document.getElementById('globalMasteryBadge').textContent = `Hazırlık: %${pct}`;
}

function showProfileGate() {
  stopActiveMedia();
  currentCourseId = null;
  currentPeriodId = null;
  document.title = `Giriş | ${manifest?.appName || 'Çalışma Stüdyosu'}`;
  document.getElementById('courseCodeBadge').textContent = 'STÜDYO';
  document.getElementById('courseTitleHeading').textContent = manifest?.appName || 'Çalışma Stüdyosu';
  document.getElementById('courseSubtitleHeading').textContent = 'Devam etmek için kullanıcı seç';

  syncUserPill();
  renderTopCourseBar(false);
  renderPeriodBar(null);
  setStudioChromeVisible(false);

  document.getElementById('loadingBanner').style.display = 'none';
  document.getElementById('view-portal').style.display = 'none';
  document.getElementById('view-studio').style.display = 'none';
  const profView = document.getElementById('view-profiles');
  profView.style.display = 'block';

  renderProfileGate(profView, {
    onSelected: () => {
      profView.style.display = 'none';
      syncUserPill();
      handleRoute();
    }
  });
}

function showPortalHome() {
  stopActiveMedia();
  currentCourseId = null;
  currentPeriodId = null;
  document.title = manifest.appName || 'Çalışma Stüdyosu';
  document.getElementById('courseCodeBadge').textContent = 'STÜDYO';
  document.getElementById('courseTitleHeading').textContent = manifest.appName || 'Çalışma Stüdyosu';
  document.getElementById('courseSubtitleHeading').textContent = manifest.appSubtitle || '';

  syncUserPill();
  renderTopCourseBar(true);
  renderPeriodBar(null);
  setStudioChromeVisible(false);

  document.getElementById('loadingBanner').style.display = 'none';
  document.getElementById('view-profiles').style.display = 'none';
  document.getElementById('view-studio').style.display = 'none';
  const portal = document.getElementById('view-portal');
  portal.style.display = 'block';

  renderCoursesHome(portal, manifest, {
    onOpenCourse: (courseId) => navigateTo(`#${courseId}`),
    onOpenPeriod: (courseId, periodId) => navigateTo(`#${courseId}/${periodId}`)
  });
}

function showCoursePeriods(course) {
  stopActiveMedia();
  currentCourseId = course.id;
  currentPeriodId = null;
  document.title = `${course.fullTitle || course.name} | Çalışma Stüdyosu`;
  document.getElementById('courseCodeBadge').textContent = course.code;
  document.getElementById('courseTitleHeading').textContent = course.fullTitle || `${course.code} ${course.name}`;
  document.getElementById('courseSubtitleHeading').textContent = 'Çalışmak istediğin dönemi seç';

  syncUserPill();
  renderTopCourseBar(true);
  renderPeriodBar(course);
  setStudioChromeVisible(false);

  document.getElementById('loadingBanner').style.display = 'none';
  document.getElementById('view-profiles').style.display = 'none';
  document.getElementById('view-studio').style.display = 'none';
  const portal = document.getElementById('view-portal');
  portal.style.display = 'block';

  renderPeriodPicker(portal, course, {
    onGoHome: () => navigateTo('#home'),
    onOpenPeriod: (courseId, periodId) => navigateTo(`#${courseId}/${periodId}`)
  });
}

async function showPeriodStudio(courseMeta, periodMeta) {
  stopActiveMedia();
  const activeProfile = getActiveProfile();
  if (!activeProfile) {
    showProfileGate();
    return;
  }

  currentCourseId = courseMeta.id;
  currentPeriodId = periodMeta.id;

  syncUserPill();
  renderTopCourseBar(true);
  renderPeriodBar(courseMeta);

  document.getElementById('view-profiles').style.display = 'none';
  document.getElementById('view-portal').style.display = 'none';
  document.getElementById('view-studio').style.display = 'none';
  const loading = document.getElementById('loadingBanner');
  loading.style.display = 'block';
  loading.innerHTML = `<div style="font-size:26px; margin-bottom:6px;">📚</div><h2>${periodMeta.label} Yükleniyor...</h2><p class="muted small">Videolar, podcastler, bilgi kartları ve soru havuzu hazırlanıyor.</p>`;

  const { course, modules } = await loadPeriodBundle(periodMeta);
  const state = loadCourseState(course.id, activeProfile.id);

  document.title = `${courseMeta.fullTitle} — ${periodMeta.label}`;
  document.getElementById('courseCodeBadge').textContent = course.code;
  document.getElementById('courseTitleHeading').textContent = `${courseMeta.fullTitle} • ${periodMeta.label}`;
  document.getElementById('courseSubtitleHeading').textContent = course.subtitle || '';

  ['dashboard', 'video', 'podcast', 'mindmap', 'flashcards', 'quiz', 'cheat'].forEach((p) => {
    document.getElementById(`panel-${p}`).innerHTML = '';
  });

  const ctx = {
    course,
    modules,
    state,
    profile: activeProfile,
    onNavigate: switchTab,
    onSave: () => {
      saveCourseState(course.id, ctx.state, activeProfile.id);
      updateGlobalBadge(ctx.modules, ctx.state);
    },
    onReset: () => {
      if (!confirm(`"${activeProfile.name}" profiline ait bu dönem ilerlemesi sıfırlansın mı?`)) return;
      ctx.state = resetCourseState(course.id, activeProfile.id);
      updateGlobalBadge(ctx.modules, ctx.state);
      renderAll();
    },
    onDashboardSync: () => renderDashboard(document.getElementById('panel-dashboard'), ctx),
    onSelectVideo: (modId) => controllers.video.selectVideo(modId),
    onSelectEpisode: (modId) => controllers.podcast.selectEpisode(modId),
    onSelectFcMod: (modId) => controllers.flashcards.setModuleFilter(modId),
    onStartExam: (bp) => controllers.quiz.startExam(bp),
    onStartPractice: (modId) => controllers.quiz.startPractice(modId)
  };

  controllers = {
    video: createVideoController(document.getElementById('panel-video'), ctx),
    podcast: createPodcastController(document.getElementById('panel-podcast'), ctx),
    mindmap: createMindmapController(document.getElementById('panel-mindmap'), ctx),
    flashcards: createFlashcardsController(document.getElementById('panel-flashcards'), ctx),
    quiz: createQuizController(document.getElementById('panel-quiz'), ctx)
  };

  function renderAll() {
    updateGlobalBadge(ctx.modules, ctx.state);
    renderDashboard(document.getElementById('panel-dashboard'), ctx);
    controllers.video.render();
    controllers.podcast.render();
    controllers.mindmap.render();
    controllers.flashcards.render();
    controllers.quiz.render();
    renderCheatSheet(document.getElementById('panel-cheat'), ctx);
  }

  renderAll();
  loading.style.display = 'none';
  document.getElementById('view-studio').style.display = 'block';
  setStudioChromeVisible(true);
  switchTab('dashboard');
}

async function handleRoute() {
  if (!manifest) return;
  if (!getActiveProfile()) {
    showProfileGate();
    return;
  }
  const raw = (window.location.hash || '#home').replace(/^#/, '').trim();
  if (!raw || raw === 'home') {
    showPortalHome();
    return;
  }
  const [cId, pId] = raw.split('/');
  const course = (manifest.courses || []).find((c) => c.id === cId);
  if (!course) {
    showPortalHome();
    return;
  }
  if (!pId) {
    showCoursePeriods(course);
    return;
  }
  const period = (course.periods || []).find((p) => p.id === pId);
  if (!period) {
    showCoursePeriods(course);
    return;
  }
  await showPeriodStudio(course, period);
}

async function init() {
  try {
    manifest = await loadManifest();
    window.addEventListener('hashchange', handleRoute);
    await handleRoute();
  } catch (err) {
    document.getElementById('loadingBanner').innerHTML = `
      <div style="font-size:26px;">⚠️</div>
      <h2>Veriler Yüklenemedi</h2>
      <p class="small muted">${err.message}</p>
    `;
  }
}

init();
