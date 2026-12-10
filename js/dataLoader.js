/**
 * Dinamik 2 seviyeli veri yükleyici:
 * data/manifest.json -> Ders (course) -> Dönem (period) -> Modül JSON dosyaları.
 * Yeni bir ders veya dönem eklemek için yalnızca data/manifest.json'a kayıt eklemeniz yeterlidir.
 */

const cache = new Map();

async function fetchJson(path) {
  if (cache.has(path)) return cache.get(path);
  const res = await fetch(path, { cache: 'no-cache' });
  if (!res.ok) {
    throw new Error(`Veri dosyası yüklenemedi (${res.status}): ${path}`);
  }
  const data = await res.json();
  cache.set(path, data);
  return data;
}

export async function loadManifest() {
  return fetchJson('data/manifest.json');
}

export async function loadPeriodBundle(periodMeta) {
  const course = await fetchJson(periodMeta.courseFile);
  const [modules, tutorial] = await Promise.all([
    Promise.all(course.modules.map(fetchJson)),
    course.tutorialFile ? fetchJson(course.tutorialFile) : null
  ]);
  modules.sort((a, b) => (a.order || 0) - (b.order || 0));
  return { course: { ...course, tutorial }, modules };
}
