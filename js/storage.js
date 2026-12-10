/**
 * Ders + Dönem bazlı localStorage ilerleme ve tema yönetimi.
 * Her ders/dönem her kullanıcının kendi cihazında bağımsız olarak saklanır.
 */

const THEME_KEY = 'calisma_studyosu_theme_v2';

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

function defaultPeriodState() {
  return {
    checklist: {},
    listened: {},
    watched: {},
    fcKnown: {},
    wrongQIds: [],
    seenQIds: [],
    examScores: []
  };
}

export function loadCourseState(storageId) {
  const key = `calisma_studyosu_${storageId}_v2`;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return defaultPeriodState();
    return Object.assign(defaultPeriodState(), JSON.parse(raw));
  } catch {
    return defaultPeriodState();
  }
}

export function saveCourseState(storageId, state) {
  const key = `calisma_studyosu_${storageId}_v2`;
  try {
    localStorage.setItem(key, JSON.stringify(state));
  } catch {}
}

export function resetCourseState(storageId) {
  const fresh = defaultPeriodState();
  saveCourseState(storageId, fresh);
  return fresh;
}
