import { esc, formatDuration } from '../utils.js';

export function renderPractice(container, { course, modules, state, onSave }) {
  const files = new Map((course.files || []).map((file) => [file.id, file]));
  const firstIncomplete = modules.findIndex((lesson) => !state.checklist[lesson.id]);
  const previousTopic = modules.findIndex((lesson) => lesson.id === state.practiceTopic);
  let index = previousTopic >= 0 ? previousTopic : Math.max(0, firstIncomplete);

  if (!modules.length) {
    container.innerHTML = '<p class="card">Henüz uygulama eklenmedi.</p>';
    return;
  }

  const tutorial = course.tutorial;
  container.innerHTML = `
    <section class="card practice-overview" aria-labelledby="practiceTitle">
      <div>
        <h2 id="practiceTitle">${esc(course.title)}</h2>
        <p>${esc(course.subtitle)}</p>
      </div>
      <p class="practice-progress" role="status"></p>
      <details class="practice-project">
        <summary>${esc(course.project.title)}</summary>
        <p>${esc(course.project.task)}</p>
        <ul>${course.project.checks.map((check) => `<li>${esc(check)}</li>`).join('')}</ul>
      </details>
    </section>

    ${tutorial ? `
    <details class="card practice-tutorial">
      <summary>Uygulamalı eğitim videosu · ${formatDuration(tutorial.duration)}</summary>
      <p>${esc(tutorial.title)}</p>
      <div class="video-frame-wrap">
        <video controls playsinline preload="none" poster="${esc(tutorial.poster)}" aria-label="${esc(tutorial.title)}">
          <source src="${esc(tutorial.video)}" type="video/mp4">
          <track src="${esc(tutorial.captions)}" kind="captions" srclang="tr" label="Türkçe">
        </video>
      </div>
      <div class="practice-video-chapters">
        ${tutorial.chapters.map((chapter) => `<button class="btn btn-sm" type="button" data-time="${esc(chapter.start)}">${formatDuration(chapter.start)} · ${esc(chapter.title)}</button>`).join('')}
      </div>
    </details>` : ''}

    <div class="practice-layout">
      <aside class="card practice-index">
        <nav aria-label="Konu listesi">
          <h3>Konular</h3>
          <ol>${modules.map((lesson, i) => `
            <li><button class="practice-topic" type="button" data-index="${i}">
              <span class="practice-topic-number" aria-hidden="true">${i + 1}.</span>
              <span>${esc(lesson.title)}</span>
              <span class="practice-topic-status"></span>
            </button></li>`).join('')}
          </ol>
        </nav>
        <label class="practice-picker">Konu seç
          <select>${modules.map((lesson, i) => `<option value="${i}">${i + 1}. ${esc(lesson.title)}</option>`).join('')}</select>
        </label>
      </aside>
      <article class="card practice-lesson" aria-labelledby="practiceLessonTitle"></article>
    </div>
  `;

  if (tutorial) {
    const player = container.querySelector('.practice-tutorial');
    const video = player.querySelector('video');
    player.querySelectorAll('[data-time]').forEach((button) => {
      button.addEventListener('click', () => {
        video.currentTime = Number(button.dataset.time);
        video.play().catch(() => {});
      });
    });
    player.addEventListener('toggle', () => {
      if (!player.open) video.pause();
    });
  }

  const article = container.querySelector('.practice-lesson');
  const progress = container.querySelector('.practice-progress');
  const chooser = container.querySelector('.practice-picker select');
  const topicButtons = [...container.querySelectorAll('.practice-topic')];

  function updateProgress() {
    const count = modules.filter((lesson) => state.checklist[lesson.id]).length;
    progress.textContent = `${count} / ${modules.length} uygulama tamamlandı`;
    topicButtons.forEach((button, i) => {
      if (i === index) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
      const done = Boolean(state.checklist[modules[i].id]);
      button.querySelector('.practice-topic-status').innerHTML = done
        ? '<span aria-hidden="true">✓</span><span class="visually-hidden">Tamamlandı</span>'
        : '';
    });
    chooser.value = String(index);
  }

  function renderLesson() {
    const lesson = modules[index];
    const downloads = (lesson.files || []).map((id) => files.get(id)).filter(Boolean);
    article.innerHTML = `
      <header>
        <p class="practice-position">${index + 1} / ${modules.length} · ${esc(lesson.minutes)} dk</p>
        <h2 id="practiceLessonTitle" tabindex="-1">${esc(lesson.title)}</h2>
        <p>${esc(lesson.outcome)}</p>
      </header>
      <section class="practice-concept">
        <h3>Mantığı</h3>
        <p>${esc(lesson.concept)}</p>
      </section>
      ${downloads.length ? `<section class="practice-files">
        <h3>Uygulama dosyaları</h3>
        <ul>${downloads.map((file) => `<li><a class="btn btn-sm" href="${esc(file.path)}" download>${esc(file.label)} ↓</a></li>`).join('')}</ul>
      </section>` : ''}
      <details class="practice-guide" open>
        <summary>Birlikte yap</summary>
        <ol class="practice-steps">${lesson.steps.map((step) => `<li>${esc(step)}</li>`).join('')}</ol>
      </details>
      <section>
        <h3>Doğru yaptığını nasıl anlarsın?</h3>
        <ul class="practice-checks">${lesson.checks.map((check) => `<li>${esc(check)}</li>`).join('')}</ul>
        <p class="practice-fix"><strong>Takılırsan</strong> ${esc(lesson.fix)}</p>
      </section>
      <section class="practice-recall">
        <h3>Bakmadan tekrar et</h3>
        <p>${esc(lesson.recall.task)}</p>
        <details>
          <summary>İpucunu göster</summary>
          <p>${esc(lesson.recall.hint)}</p>
        </details>
      </section>
      <details class="practice-sources">
        <summary>Adobe kaynakları</summary>
        <ul>${lesson.sources.map((source) => `<li><a href="${esc(source.url)}" target="_blank" rel="noopener noreferrer">${esc(source.label)}</a></li>`).join('')}</ul>
      </details>
      <footer class="practice-footer">
        <label class="practice-complete">
          <input type="checkbox" ${state.checklist[lesson.id] ? 'checked' : ''}> Uygulamayı tamamladım
        </label>
        <div class="practice-pagination">
          <button type="button" class="btn btn-sm" data-action="previous" ${index === 0 ? 'disabled' : ''}>← Önceki</button>
          <button type="button" class="btn btn-sm btn-primary" data-action="next" ${index === modules.length - 1 ? 'disabled' : ''}>Sonraki →</button>
        </div>
      </footer>
    `;
    article.querySelector('input').addEventListener('change', (event) => {
      onSave({ checklist: { [lesson.id]: event.target.checked } });
      updateProgress();
    });
    article.querySelector('[data-action="previous"]').addEventListener('click', () => openLesson(index - 1));
    article.querySelector('[data-action="next"]').addEventListener('click', () => openLesson(index + 1));
    updateProgress();
  }

  function openLesson(nextIndex) {
    index = nextIndex;
    onSave({ practiceTopic: modules[index].id });
    renderLesson();
    article.querySelector('h2').focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }

  chooser.addEventListener('change', () => openLesson(Number(chooser.value)));
  topicButtons.forEach((button, i) => button.addEventListener('click', () => openLesson(i)));
  renderLesson();
}
