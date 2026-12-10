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
        <p class="eyebrow">Ders arşivi / ${String(courses.length).padStart(2, '0')} ders</p>
        <h2 id="portalTitle">DERSİNİ SEÇ.<br><span>ÇALIŞ.</span><br>TEKRAR ET.</h2>
        <p>Sınava hazırlan veya bir programı adım adım öğren. Kaldığın yerden devam etmek için dersini aç.</p>
        <p class="portal-note">İlerlemen kendi tarayıcında saklanır.</p>
      </section>
      <section class="course-directory" aria-labelledby="directoryTitle">
        <h2 class="visually-hidden" id="directoryTitle">Dersler</h2>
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
        <button class="btn js-open-course" type="button">Dersi aç →</button>
        <div class="course-shortcuts"></div>
      </div>
    `;

    card.querySelector('.js-open-course').addEventListener('click', () => handlers.onOpenCourse(course.id));

    const shortcuts = card.querySelector('.course-shortcuts');
    (course.periods || []).forEach((period) => {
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
    <header class="picker-heading">
      <button class="btn btn-sm" id="backToHomeBtn" type="button">← Tüm dersler</button>
      <h2>${course.format === 'practice' ? 'Program seç' : 'Dönem seç'}</h2>
    </header>
    <div class="grid-2" id="periodPickerGrid"></div>
  `;

  container.querySelector('#backToHomeBtn').addEventListener('click', handlers.onGoHome);

  const grid = container.querySelector('#periodPickerGrid');
  (course.periods || []).forEach((p, idx) => {
    const card = document.createElement('div');
    card.className = 'card period-pick-card';

    card.innerHTML = `
      <span class="eyebrow">[${String(idx+1).padStart(2,'0')}] ${esc(p.badge || p.label)}</span>
      <h2>${esc(p.label)}</h2>
      <p class="small muted" style="margin:0 0 16px;">${esc(p.description || '')}</p>
      <button class="btn ${idx === 0 ? 'btn-primary' : 'btn-accent'} js-enter-period" type="button">${course.format === 'practice' ? 'Uygulamaları aç →' : 'Çalışmaya başla →'}</button>
    `;
    card.querySelector('.js-enter-period').addEventListener('click', () => handlers.onOpenPeriod(course.id, p.id));
    grid.appendChild(card);
  });
}
