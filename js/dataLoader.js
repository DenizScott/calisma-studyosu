/**
 * Dinamik veri yükleyici:
 * data/manifest.json -> seçili dersin course.json -> modül JSON dosyaları.
 * Yeni bir ders veya modül eklemek için yalnızca JSON eklemeniz yeterlidir.
 */

async function fetchJson(path) {
  const res = await fetch(path, { cache: 'no-cache' });
  if (!res.ok) {
    throw new Error(`Veri dosyası yüklenemedi (${res.status}): ${path}`);
  }
  return res.json();
}

export async function loadManifest() {
  return fetchJson('data/manifest.json');
}

export async function loadCourseBundle(courseMeta) {
  const course = await fetchJson(courseMeta.courseFile);
  const modules = await Promise.all(course.modules.map((mPath) => fetchJson(mPath)));
  modules.sort((a, b) => (a.order || 0) - (b.order || 0));
  return { course, modules };
}
