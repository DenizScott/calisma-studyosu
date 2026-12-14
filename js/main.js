/**
 * Uygulama giriş noktası:
 *   1) #home -> Ana Dersler Portalı (örn. TAR 2002 Atatürk İlkeleri ve İnkılap Tarihi)
 *   2) #<courseId> -> Ders içi Dönem Seçimi (örn. Final Dönemi / Vize Dönemi)
 *   3) #<courseId>/<periodId> -> Dönem Çalışma Stüdyosu veya konu bazlı uygulamalı eğitim
 */

import { loadManifest, loadPeriodBundle } from './dataLoader.js?v=2.6';
import {
  getTheme,
  setTheme,
  loadCourseState,
  saveCourseState,
  resetCourseState
} from './storage.js';
import { renderCoursesHome, renderPeriodPicker } from './ui/home.js?v=2.6';
import { renderPractice } from './ui/practice.js?v=2.6';
import { esc } from './utils.js';
import { renderDashboard } from './ui/dashboard.js?v=2.6';
import { createVideoController } from './ui/video.js?v=2.6';
import { createPodcastController } from './ui/podcast.js?v=2.6';
import { createMindmapController } from './ui/mindmap.js?v=2.6';
import { createFlashcardsController } from './ui/flashcards.js?v=2.6';
import { createQuizController } from './ui/quiz.js?v=2.6';
import { renderCheatSheet } from './ui/cheat.js?v=2.6';

let manifest = null;
let currentCourseId = null;
let currentPeriodId = null;
let activeTab = 'dashboard';
let controllers = {};

// Tema
let currentTheme = getTheme();
function applyTheme() {
  setTheme(currentTheme);
  const button = document.getElementById('themeToggle');
  button.textContent = currentTheme === 'dark' ? 'Açık' : 'Koyu';
  button.setAttribute('aria-label', button.textContent + ' temaya geç');
  document.querySelector('meta[name="theme-color"]').content = currentTheme === 'dark' ? '#151515' : '#fafafa';
}
applyTheme();
document.getElementById('themeToggle').addEventListener('click', () => {
  currentTheme = currentTheme === 'dark' ? 'light' : 'dark';
  applyTheme();
});

function navigateTo(hash) {
  if (window.location.hash !== hash) {
    window.location.hash = hash;
  } else {
    handleRoute();
  }
}

function stopActiveMedia() {
  document.querySelectorAll('.screen iframe').forEach(frame => frame.remove());
  document.querySelectorAll('audio, video').forEach((el) => {
    try { el.pause(); } catch {}
  });
}

function switchTab(tabId) {
  activeTab = tabId;
  document.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === tabId);
    btn.setAttribute('aria-pressed', String(btn.dataset.tab === tabId));
  });
  document.querySelectorAll('.panel').forEach((panel) => {
    panel.classList.toggle('active', panel.id === `panel-${tabId}`);
  });
  window.scrollTo({ top: 0 });
}

document.querySelectorAll('[data-tab]').forEach((btn) => {
  btn.addEventListener('click', () => switchTab(btn.dataset.tab));
});

function renderTopCourseBar() {
  const bar = document.getElementById('courseNavBar');
  bar.style.display = 'flex';
  bar.innerHTML = '';

  const homeBtn = document.createElement('button');
  homeBtn.type = 'button';
  homeBtn.className = 'course-tab' + (!currentCourseId ? ' active' : '');
  homeBtn.textContent = 'Tüm Dersler';
  homeBtn.addEventListener('click', () => navigateTo('#home'));
  bar.appendChild(homeBtn);

  (manifest.courses || []).forEach((c) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'course-tab' + (currentCourseId === c.id ? ' active' : '');
    const title = c.fullTitle || [c.code, c.name].filter(Boolean).join(' ');
    btn.setAttribute('aria-label', title);
    btn.title = title;
    if (c.code) {
      const code = document.createElement('span');
      code.className = 'course-tab-code';
      code.textContent = c.code;
      btn.appendChild(code);
    }
    const label = document.createElement('span');
    label.className = 'course-tab-title';
    label.textContent = title;
    btn.appendChild(label);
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
  bar.innerHTML = '';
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

function showPortalHome() {
  stopActiveMedia();
  currentCourseId = null;
  currentPeriodId = null;
  document.title = manifest.appName || 'Çalışma Stüdyosu';
  document.getElementById('courseCodeBadge').textContent = 'STÜDYO';
  document.getElementById('courseTitleHeading').textContent = manifest.appName || 'Çalışma Stüdyosu';
  document.getElementById('courseSubtitleHeading').textContent = manifest.appSubtitle || '';

  renderTopCourseBar();
  renderPeriodBar(null);
  setStudioChromeVisible(false);

  document.getElementById('loadingBanner').style.display = 'none';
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
  document.getElementById('courseTitleHeading').textContent = course.name || course.fullTitle;
  document.getElementById('courseSubtitleHeading').textContent = course.format === 'practice' ? 'Uygulama dersine başla' : 'Çalışmak istediğin dönemi seç';

  renderTopCourseBar();
  renderPeriodBar(course);
  setStudioChromeVisible(false);

  document.getElementById('loadingBanner').style.display = 'none';
  document.getElementById('view-studio').style.display = 'none';
  const portal = document.getElementById('view-portal');
  portal.style.display = 'block';

  renderPeriodPicker(portal, course, {
    onGoHome: () => navigateTo('#home'),
    onOpenPeriod: (courseId, periodId) => navigateTo(`#${courseId}/${periodId}`)
  });
}

async function showPeriodStudio(courseMeta, periodMeta) {
  const route = window.location.hash;
  stopActiveMedia();
  setStudioChromeVisible(false);
  currentCourseId = courseMeta.id;
  currentPeriodId = periodMeta.id;

  renderTopCourseBar();
  renderPeriodBar(courseMeta);

  document.getElementById('view-portal').style.display = 'none';
  document.getElementById('view-studio').style.display = 'none';
  const loading = document.getElementById('loadingBanner');
  loading.style.display = 'block';
  loading.innerHTML = `<h2>${esc(periodMeta.label)} Yükleniyor...</h2>`;

  const { course, modules } = await loadPeriodBundle(periodMeta);
  if (window.location.hash !== route) return;
  const state = loadCourseState(course.id);

  document.title = `${courseMeta.fullTitle} — ${periodMeta.label}`;
  document.getElementById('courseCodeBadge').textContent = course.code;
  document.getElementById('courseTitleHeading').textContent = courseMeta.name;
  document.getElementById('courseSubtitleHeading').textContent = periodMeta.label;

  if (courseMeta.format === 'practice') {
    const portal = document.getElementById('view-portal');
    renderPractice(portal, {
      course,
      modules,
      state,
      onSave(update) {
        const latest = loadCourseState(course.id);
        const checklist = { ...state.checklist, ...latest.checklist, ...update.checklist };
        const practiceSteps = { ...latest.practiceSteps, ...update.practiceSteps };
        Object.assign(state, latest, update, { checklist, practiceSteps });
        saveCourseState(course.id, state);
      }
    });
    loading.style.display = 'none';
    portal.style.display = 'block';
    window.scrollTo({ top: 0 });
    return;
  }

  ['dashboard', 'video', 'podcast', 'mindmap', 'flashcards', 'quiz', 'cheat'].forEach((p) => {
    document.getElementById(`panel-${p}`).innerHTML = '';
  });

  const ctx = {
    course,
    modules,
    state,
    onNavigate: switchTab,
    onSave: () => {
      saveCourseState(course.id, ctx.state);
      updateGlobalBadge(ctx.modules, ctx.state);
    },
    onReset: () => {
      if (!confirm('Bu döneme ait tüm çalışma ilerlemen, kartlar ve deneme puanların sıfırlansın mı?')) return;
      ctx.state = resetCourseState(course.id);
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
  const requested = (window.location.hash || '#home').replace(/^#/, '').trim();
  const redirects = manifest.redirects || {};
  const raw = Object.hasOwn(redirects, requested) ? redirects[requested] : requested;
  if (raw !== requested) window.history.replaceState(window.history.state, '', `#${raw}`);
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
  if (period.page) {
    stopActiveMedia();
    window.location.replace(period.page);
    return;
  }
  const route = window.location.hash;
  try {
    await showPeriodStudio(course, period);
  } catch (error) {
    if (window.location.hash === route) showLoadError(error);
  }
}

async function init() {
  try {
    manifest = await loadManifest();
    window.addEventListener('hashchange', handleRoute);
    await handleRoute();
  } catch (err) {
    showLoadError(err);
  }
}

function showLoadError(error) {
  const loading = document.getElementById('loadingBanner');
  loading.style.display = 'block';
  loading.innerHTML = `
    <h2>Veriler Yüklenemedi</h2>
    <p class="small muted">${esc(error.message)}</p>
  `;
}

init();
