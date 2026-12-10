/**
 * Ders bazlı localStorage ilerleme ve tema yönetimi.
 * Her yeni ders kendi anahtarında bağımsız olarak saklanır.
 */

const THEME_KEY = 'calisma_studyosu_theme_v1';

export function getTheme() {
  try {
    return localStorage.getItem(THEME_KEY) || 'light';
  } catch {
    return 'light';
  }
}

export function setTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {}
}

function defaultCourseState() {
  return {
    checklist: {},
    listened: {},
    fcKnown: {},
    wrongQIds: [],
    seenQIds: [],
    examScores: []
  };
}

export function loadCourseState(courseId) {
  const key = `calisma_studyosu_course_${courseId}_v1`;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return defaultCourseState();
    return Object.assign(defaultCourseState(), JSON.parse(raw));
  } catch {
    return defaultCourseState();
  }
}

export function saveCourseState(courseId, state) {
  const key = `calisma_studyosu_course_${courseId}_v1`;
  try {
    localStorage.setItem(key, JSON.stringify(state));
  } catch {}
}

export function resetCourseState(courseId) {
  const fresh = defaultCourseState();
  saveCourseState(courseId, fresh);
  return fresh;
}
