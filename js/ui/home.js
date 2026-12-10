/**
 * Ana Sayfa (Dersler Portalı) ve Ders İçi Dönem Seçim Ekranı
 * Siteye girince önce Dersler görünür -> Derse tıklayınca Dönemler (örn. Final Dönemi) çıkar.
 */

import { esc } from '../utils.js';

export function renderCoursesHome(container, manifest, handlers) {
  const courses = manifest.courses || [];
  container.innerHTML = `
    <div class="card exam-banner" style="margin-bottom:18px;">
      <span class="badge" style="background:rgba(255,255,255,0.2); color:#fff;">ÇALIŞMA STÜDYOSU</span>
      <h2 style="margin-top:8px; font-size:23px;">Dersini Seç, Dönemine Gir, Çalışmaya Başla</h2>
      <p class="muted small" style="margin:6px 0 0; max-width:720px;">
        Her ders kendi sekmesinde ve kendi dönemleri (Vize / Final) altında düzenlenir. İlerleme yalnızca kendi cihazında saklanır; arkadaşlarınla güvenle paylaşabilirsin.
      </p>
    </div>

    <div class="grid-2" id="coursePortalGrid"></div>
  `;

  const grid = container.querySelector('#coursePortalGrid');
  courses.forEach((course) => {
    const card = document.createElement('div');
    card.className = 'card course-hub-card';
    card.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:10px;">
        <div style="display:flex; align-items:center; gap:10px;">
          <span class="course-hub-ico">${esc(course.icon || '📚')}</span>
          <div>
            <span class="badge badge-high">${esc(course.code)}</span>
            <h2 style="margin:6px 0 0; font-size:19px;">${esc(course.fullTitle || `${course.code} ${course.name}`)}</h2>
          </div>
        </div>
      </div>
      <p class="small muted" style="margin:10px 0 14px;">${esc(course.description || '')}</p>
      <div style="display:flex; flex-wrap:wrap; gap:8px; align-items:center; justify-content:space-between;">
        <div style="display:flex; flex-wrap:wrap; gap:8px;" class="js-period-pills"></div>
        <button class="btn btn-primary js-open-course" type="button">Derse Gir →</button>
      </div>
    `;

    card.querySelector('.js-open-course').addEventListener('click', () => handlers.onOpenCourse(course.id));

    const pillWrap = card.querySelector('.js-period-pills');
    (course.periods || []).forEach((p, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = idx === 0 ? 'btn btn-sm btn-accent' : 'btn btn-sm';
      btn.textContent = p.label;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        handlers.onOpenPeriod(course.id, p.id);
      });
      pillWrap.appendChild(btn);
    });

    grid.appendChild(card);
  });

  // Extensibility info card
  const extCard = document.createElement('div');
  extCard.className = 'card';
  extCard.style.cssText = 'border:2px dashed var(--border); background:var(--surface-2); display:flex; flex-direction:column; justify-content:center;';
  extCard.innerHTML = `
    <span class="badge badge-accent" style="width:fit-content;">MODÜLER MİMARİ</span>
    <h3 style="margin-top:10px;">+ Yeni Ders Eklemeye Hazır</h3>
    <p class="small muted" style="margin:4px 0 0;">
      Yeni bir ders (ör. <strong>Genel İletişim</strong>, <strong>Türk Dili</strong> vb.) eklendiğinde burada kendi kartıyla ve üstteki ders sekmelerinde anında yerini alır.
    </p>
  `;
  grid.appendChild(extCard);
}

export function renderPeriodPicker(container, course, handlers) {
  container.innerHTML = `
    <div class="card">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
        <div>
          <span class="badge badge-high">${esc(course.code)}</span>
          <h2 style="margin:6px 0 4px; font-size:22px;">${esc(course.fullTitle || `${course.code} ${course.name}`)}</h2>
          <p class="small muted" style="margin:0;">Çalışmak istediğin dönemi seç:</p>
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
      <button class="btn ${idx === 0 ? 'btn-primary' : 'btn-accent'} js-enter-period" type="button">${esc(p.label)} Stüdyosunu Aç →</button>
    `;
    card.querySelector('.js-enter-period').addEventListener('click', () => handlers.onOpenPeriod(course.id, p.id));
    grid.appendChild(card);
  });
}
