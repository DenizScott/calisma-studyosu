/**
 * Çoklu Kullanıcı Profili + Ders/Dönem bazlı localStorage yönetimi.
 * Her kullanıcı profilinin ilerlemesi tamamen izole saklanır; sabit kişisel veri içermez.
 */

const THEME_KEY = 'calisma_studyosu_theme_v2';
const PROFILES_KEY = 'calisma_studyosu_profiles_v1';
const ACTIVE_PROFILE_KEY = 'calisma_studyosu_active_profile_v1';

export const AVATAR_OPTIONS = ['🎓', '📚', '🚀', '⚡', '🧠', '🦉', '🎯', '🌟'];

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

export function listProfiles() {
  try {
    const raw = localStorage.getItem(PROFILES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveProfiles(profiles) {
  try {
    localStorage.setItem(PROFILES_KEY, JSON.stringify(profiles));
  } catch {}
}

export function createProfile(name, avatar = '🎓') {
  const trimmed = String(name || '').trim().slice(0, 28);
  if (!trimmed) throw new Error('Lütfen bir kullanıcı adı gir.');
  const profiles = listProfiles();
  const id = 'u_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
  const profile = {
    id,
    name: trimmed,
    avatar: avatar || '🎓',
    createdAt: new Date().toISOString()
  };
  profiles.push(profile);
  saveProfiles(profiles);
  setActiveProfileId(id);
  return profile;
}

export function deleteProfile(profileId) {
  const profiles = listProfiles().filter((p) => p.id !== profileId);
  saveProfiles(profiles);
  if (getActiveProfileId() === profileId) {
    clearActiveProfile();
  }
  // Kullanıcıya ait dönem verilerini de temizle
  try {
    const prefix = `calisma_studyosu_${profileId}_`;
    const toRemove = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(prefix)) toRemove.push(k);
    }
    toRemove.forEach((k) => localStorage.removeItem(k));
  } catch {}
}

export function getActiveProfileId() {
  try {
    return sessionStorage.getItem(ACTIVE_PROFILE_KEY) || null;
  } catch {
    return null;
  }
}

export function getActiveProfile() {
  const id = getActiveProfileId();
  if (!id) return null;
  return listProfiles().find((p) => p.id === id) || null;
}

export function setActiveProfileId(profileId) {
  try {
    sessionStorage.setItem(ACTIVE_PROFILE_KEY, profileId);
  } catch {}
}

export function clearActiveProfile() {
  try {
    sessionStorage.removeItem(ACTIVE_PROFILE_KEY);
  } catch {}
}

export function getProfileSummary(profileId) {
  let knownCards = 0;
  let exams = 0;
  try {
    const prefix = `calisma_studyosu_${profileId}_`;
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(prefix)) {
        const st = JSON.parse(localStorage.getItem(k) || '{}');
        knownCards += Object.keys(st.fcKnown || {}).length;
        exams += (st.examScores || []).length;
      }
    }
  } catch {}
  return { knownCards, exams };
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

export function loadCourseState(storageId, profileId) {
  const pid = profileId || getActiveProfileId() || 'guest';
  const key = `calisma_studyosu_${pid}_${storageId}_v2`;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return defaultPeriodState();
    return Object.assign(defaultPeriodState(), JSON.parse(raw));
  } catch {
    return defaultPeriodState();
  }
}

export function saveCourseState(storageId, state, profileId) {
  const pid = profileId || getActiveProfileId() || 'guest';
  const key = `calisma_studyosu_${pid}_${storageId}_v2`;
  try {
    localStorage.setItem(key, JSON.stringify(state));
  } catch {}
}

export function resetCourseState(storageId, profileId) {
  const fresh = defaultPeriodState();
  saveCourseState(storageId, fresh, profileId);
  return fresh;
}
