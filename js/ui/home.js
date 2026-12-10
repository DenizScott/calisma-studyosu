/**
 * Ana Sayfa (Dersler Portalı) ve Ders İçi Dönem Seçim Ekranı
 * Siteye girince önce Dersler görünür -> Derse tıklayınca Dönemler (örn. Final Dönemi) çıkar.
 */

import { esc } from '../utils.js';

export function renderCoursesHome(container, manifest, handlers) {
  const courses = manifest.courses || [];
  container.innerHTML = `
    <div class="course-portal">
      <section class="portal-intro" aria-labelledby="portalTitle">
        <h2 id="portalTitle">Dersini seç.<br><span>Dönemine gir.</span><br>Çalışmaya başla.</h2>
        <p>Ders notlarını tekrar et veya örnek dosyalarla video ve animasyon çalış.</p>
        <p class="portal-note">İlerlemen kendi tarayıcında saklanır.</p>
      </section>
      <section class="course-directory" aria-labelledby="directoryTitle">
        <h2 id="directoryTitle">Dersler</h2>
        <div class="course-list" id="coursePortalGrid"></div>
      </section>
    </div>
  `;

  const list = container.querySelector('#coursePortalGrid');
  if (!courses.length) {
    list.innerHTML = '<p class="course-hub-body muted">Henüz ders eklenmedi.</p>';
  }

  courses.forEach((course) => {
    const card = document.createElement('article');
    card.className = 'course-hub-card';
    card.innerHTML = `
      <div class="course-hub-body">
        <span class="course-hub-code">${esc(course.code)}</span>
        <h3>${esc(course.name || course.fullTitle || course.code)}</h3>
        <p>${esc(course.description || '')}</p>
      </div>
      <div class="course-hub-actions">
        <button class="btn js-open-course" type="button">${course.format === 'practice' ? 'Eğitimi Gör →' : 'Dönemleri Gör →'}</button>
        <div class="course-shortcuts"></div>
      </div>
    `;

    card.querySelector('.js-open-course').addEventListener('click', () => handlers.onOpenCourse(course.id));

    const shortcuts = card.querySelector('.course-shortcuts');
    (course.format === 'practice' ? [] : course.periods || []).forEach((period) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'btn btn-sm';
      button.textContent = period.label;
      button.setAttribute('aria-label', `${course.fullTitle || course.name || course.code} — ${period.label}`);
      button.addEventListener('click', () => handlers.onOpenPeriod(course.id, period.id));
      shortcuts.appendChild(button);
    });

    list.appendChild(card);
  });
}

export function renderPeriodPicker(container, course, handlers) {
  container.innerHTML = `
    <div class="card">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
        <div>
          <span class="badge badge-high">${esc(course.code)}</span>
          <h2 style="margin:6px 0 4px; font-size:22px;">${esc(course.fullTitle || `${course.code} ${course.name}`)}</h2>
          <p class="small muted" style="margin:0;">${course.format === 'practice' ? 'Konu anlatımlarına ve uygulama dosyalarına geç.' : 'Çalışmak istediğin dönemi seç:'}</p>
        </div>
        <button class="btn btn-sm" id="backToHomeBtn" type="button">← Tüm Dersler</button>
      </div>
    </div>

    <div class="grid-2" id="periodPickerGrid"></div>
  `;

  container.querySelector('#backToHomeBtn').addEventListener('click', handlers.onGoHome);

  const grid = container.querySelector('#periodPickerGrid');
  (course.periods || []).forEach((p, idx) => {
    const card = document.createElement('div');
    card.className = 'card period-pick-card';
    card.style.borderTop = idx === 0 ? '4px solid var(--primary)' : '4px solid var(--accent)';
    card.innerHTML = `
      <span class="badge ${idx === 0 ? 'badge-high' : 'badge-accent'}">${esc(p.badge || p.label)}</span>
      <h2 style="margin:10px 0 6px; font-size:21px;">${esc(p.label)}</h2>
      <p class="small muted" style="margin:0 0 16px;">${esc(p.description || '')}</p>
      <button class="btn ${idx === 0 ? 'btn-primary' : 'btn-accent'} js-enter-period" type="button">${course.format === 'practice' ? 'Konulara Başla →' : `${esc(p.label)} Stüdyosunu Aç →`}</button>
    `;
    card.querySelector('.js-enter-period').addEventListener('click', () => handlers.onOpenPeriod(course.id, p.id));
    grid.appendChild(card);
  });
}
