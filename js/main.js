/**
 * Uygulama giriş noktası (Bootstrap, Sekme Yönlendirme ve Ders Seçici)
 * Yeni bir özellik/sekme eklemek için:
 *  1) index.html'e sekme butonu ve <section id="panel-..."> ekleyin,
 *  2) js/ui/ altına yeni bileşeni yazın ve burada başlatın.
 */

import { loadManifest, loadCourseBundle } from './dataLoader.js';
import { getTheme, setTheme, loadCourseState, saveCourseState, resetCourseState } from './storage.js';
import { renderDashboard } from './ui/dashboard.js';
import { createPodcastController } from './ui/podcast.js';
import { createMindmapController } from './ui/mindmap.js';
import { createFlashcardsController } from './ui/flashcards.js';
import { createQuizController } from './ui/quiz.js';
import { renderCheatSheet } from './ui/cheat.js';

let manifest = null;
let activeTab = 'dashboard';
let activeCtx = null;
let controllers = {};

// Tema başlatma
let currentTheme = getTheme();
setTheme(currentTheme);
document.getElementById('themeToggle').addEventListener('click', () => {
  currentTheme = currentTheme === 'dark' ? 'light' : 'dark';
  setTheme(currentTheme);
});

// Sekme geçişi (Masaüstü + Mobil senkron)
export function switchTab(tabId) {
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

function updateGlobalBadge(modules, state) {
  const allFc = modules.flatMap((m) => m.flashcards || []);
  const known = allFc.filter((f) => state.fcKnown[f.id]).length;
  const listened = modules.filter((m) => state.listened[m.id]).length;
  const pct = Math.round(((known / Math.max(1, allFc.length)) * 0.65 + (listened / Math.max(1, modules.length)) * 0.35) * 100);
  document.getElementById('globalMasteryBadge').textContent = `Hazırlık: %${pct}`;
}

async function mountCourse(courseMeta) {
  const loading = document.getElementById('loadingBanner');
  loading.style.display = 'block';

  const { course, modules } = await loadCourseBundle(courseMeta);
  const state = loadCourseState(course.id);

  document.title = `${course.code} — ${course.title} | Çalışma Stüdyosu`;
  document.getElementById('courseCodeBadge').textContent = course.code;
  document.getElementById('courseTitleHeading').textContent = course.title;
  document.getElementById('courseSubtitleHeading').textContent = course.subtitle || '';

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
      if (!confirm('Bu derse ait tüm çalışma ilerlemen, kartlar ve deneme puanların sıfırlansın mı?')) return;
      ctx.state = resetCourseState(course.id);
      updateGlobalBadge(ctx.modules, ctx.state);
      renderAll();
    },
    onDashboardSync: () => renderDashboard(document.getElementById('panel-dashboard'), ctx),
    onSelectEpisode: (modId) => controllers.podcast.selectEpisode(modId),
    onSelectFcMod: (modId) => controllers.flashcards.setModuleFilter(modId),
    onStartExam: (bp) => controllers.quiz.startExam(bp),
    onStartPractice: (modId) => controllers.quiz.startPractice(modId)
  };
  activeCtx = ctx;

  controllers = {
    podcast: createPodcastController(document.getElementById('panel-podcast'), ctx),
    mindmap: createMindmapController(document.getElementById('panel-mindmap'), ctx),
    flashcards: createFlashcardsController(document.getElementById('panel-flashcards'), ctx),
    quiz: createQuizController(document.getElementById('panel-quiz'), ctx)
  };

  function renderAll() {
    updateGlobalBadge(ctx.modules, ctx.state);
    renderDashboard(document.getElementById('panel-dashboard'), ctx);
    controllers.podcast.render();
    controllers.mindmap.render();
    controllers.flashcards.render();
    controllers.quiz.render();
    renderCheatSheet(document.getElementById('panel-cheat'), ctx);
  }

  renderAll();
  loading.style.display = 'none';
  switchTab(activeTab);
}

async function init() {
  try {
    manifest = await loadManifest();
    const select = document.getElementById('courseSelect');
    if ((manifest.courses || []).length > 1) {
      select.style.display = 'inline-block';
      select.innerHTML = manifest.courses.map((c) => `<option value="${c.id}">${c.code} — ${c.name}</option>`).join('');
      select.addEventListener('change', () => {
        const chosen = manifest.courses.find((c) => c.id === select.value);
        if (chosen) mountCourse(chosen);
      });
    }
    const initial = manifest.courses.find((c) => c.id === manifest.defaultCourseId) || manifest.courses[0];
    await mountCourse(initial);
  } catch (err) {
    document.getElementById('loadingBanner').innerHTML = `
      <div style="font-size:26px;">⚠️</div>
      <h2>Veriler Yüklenemedi</h2>
      <p class="small muted">${err.message}</p>
      <p class="tiny muted">Yerel bilgisayarda test ediyorsan <code>python -m http.server 8000</code> komutuyla sunucu başlatıp <code>http://localhost:8000</code> adresinden açmalısın.</p>
    `;
  }
}

init();
