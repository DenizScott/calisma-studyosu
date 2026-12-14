'use strict';

const main = document.querySelector('#main');
const tabs = [...document.querySelectorAll('#tabs a')];
const lessons = study.lessons;
const cards = lessons.flatMap(lesson => lesson.cards.map(([front, back], i) => ({
  id: lesson.id + '-' + i, lesson: lesson.id, front, back
})));
const bank = lessons.flatMap(lesson => lesson.questions.map(([text, correct, alternatives, feedback]) => ({
  lesson: lesson.id, text, correct, choices: [correct, ...alternatives], feedback
})));
const key = 'genel-iletisim-final-v1';
let saved = {};
try { saved = JSON.parse(localStorage.getItem(key) || '{}') || {}; } catch {}
const state = { done: {}, known: {}, theme: 'light', lesson: lessons[0].id, ...saved };
let cardIndex = 0;
let filter = 'all';
let onlyUnknown = false;
let revealed = false;
let exam = null;
let review = null;

function persist() {
  try { localStorage.setItem(key, JSON.stringify(state)); } catch {}
}

function escape(text) {
  return String(text ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
}

function shuffle(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function showTheme() {
  document.documentElement.dataset.theme = state.theme;
  const button = document.querySelector('#theme');
  button.textContent = state.theme === 'dark' ? 'Açık tema' : 'Koyu tema';
  button.setAttribute('aria-pressed', state.theme === 'dark');
}

function route() {
  const [view = 'rota', id] = location.hash.slice(1).split('/');
  return [Object.hasOwn(views, view) ? view : 'rota', id];
}

function render(focus = false) {
  const [view, id] = route();
  for (const link of tabs) {
    const current = link.hash === '#' + view;
    link.classList.toggle('active', current);
    if (current) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  views[view](id);
  if (focus) main.focus({ preventScroll: true });
}

function rota() {
  const known = cards.filter(card => state.known[card.id]).length;
  main.innerHTML = `
    <section class="card exam-banner hero">
      <h2>Genel İletişim finaline hazırlan</h2>
      <p>${escape(study.scope)}</p>
      <div class="tools"><a class="btn btn-primary" href="#video">Videoyu izle · 15:27</a>
        <a class="btn" href="#anlatim/${escape(state.lesson)}">Konu anlatımına geç</a>
        <a class="btn" href="#sinav">Denemeyi aç</a></div>
      <div class="grid-4">
        <div class="stat-box"><div class="stat-val">${lessons.filter(lesson => state.done[lesson.id]).length}/${lessons.length}</div><div class="stat-lbl">Tamamlanan konu</div></div>
        <div class="stat-box"><div class="stat-val">${known}/${cards.length}</div><div class="stat-lbl">Bilinen kart</div></div>
        <div class="stat-box"><div class="stat-val">${bank.length}</div><div class="stat-lbl">Alıştırma sorusu</div></div>
        <div class="stat-box"><div class="stat-val">${state.best ?? '—'}</div><div class="stat-lbl">En iyi deneme / 100</div></div>
      </div>
    </section>
    <div class="section-grid">
      <section class="card"><h2>Çalışma rotası</h2>
        <ol><li>Vize köprüsünü çalış, özellikle iletişim modellerini ve türlerini hatırla.</li><li>Vize sonrası konuları örnekleriyle çalış. Her konudaki mini durakta cevabı açmadan düşün.</li>
        <li>Bilgi kartlarında bilmediklerini ayır ve denemeyi çöz.</li><li>Sınav sabahı Hızlı Özet’i oku.</li></ol>
      </section>
      <section class="card"><h2>Konular</h2>
        ${lessons.map(lesson => `<div class="check-item"><input type="checkbox" data-done="${lesson.id}" ${state.done[lesson.id] ? 'checked' : ''} aria-label="${escape(lesson.title)} tamamlandı"><div><a href="#anlatim/${lesson.id}">${escape(lesson.title)}</a><div class="tiny muted">${escape(lesson.label)} · ${lesson.minutes} dk</div></div></div>`).join('')}
      </section>
    </div>`;
}

function anlatim(id) {
  const lesson = lessons.find(item => item.id === id) || lessons.find(item => item.id === state.lesson) || lessons[0];
  state.lesson = lesson.id;
  persist();
  const next = lessons[lessons.indexOf(lesson) + 1];
  main.innerHTML = `
    <div class="section-grid">
      <aside class="card"><h2>Konu anlatımı</h2><nav class="topic-list" aria-label="Konular">
        ${lessons.map(item => `<a class="btn" href="#anlatim/${item.id}" aria-current="${item.id === lesson.id}">${state.done[item.id] ? '✓ ' : ''}${escape(item.title)}</a>`).join('')}
      </nav></aside>
      <article class="card lesson">
        <p class="muted small">${escape(lesson.label)} · ${lesson.minutes} dk</p>
        <h2>${escape(lesson.title)}</h2><p>${escape(lesson.intro)}</p>
        ${lesson.sections.map(([head, text]) => `<h3>${escape(head)}</h3><p>${escape(text)}</p>`).join('')}
        <div class="study-example"><strong>Bir örnek üzerinden</strong><p>${escape(lesson.example)}</p></div>
        <details><summary>${escape(lesson.recall[0])}</summary><p>${escape(lesson.recall[1])}</p></details>
        <div class="tools"><label><input type="checkbox" data-done="${lesson.id}" ${state.done[lesson.id] ? 'checked' : ''}> Tamamladım</label>
          <a class="btn btn-primary" href="${next ? '#anlatim/' + next.id : '#kartlar'}">${next ? 'Sonraki konu' : 'Kartlara geç'} →</a>
        </div>
      </article>
    </div>`;
}

function video(section) {
  const chapters = [[0, "İletişim süreci"], [85.0, "Vize • A ve B kitapçıkları"], [155.958, "Kanallar ve yeni medya"], [237.583, "Kişiselleştirme"], [309.458, "Vize • Soru kökünü ayır"], [385.167, "Sosyal İkilem"], [456.458, "Sosyal İkilem ve Mutlu Binark"], [531.417, "Algoritmalar ve eleştirel okuma"], [610.958, "Dijital okuryazarlık"], [689.667, "Final • Üç konuyu bağla"], [767.042, "Medya etiği"], [846.417, "Dil ve kültür"]];
  main.innerHTML = `<section class="card">
    <h2>Genel İletişim · Final anlatımı</h2>
    <video controls playsinline preload="metadata" src="ders.mp4?v=elio3" aria-label="Genel İletişim konu anlatımı"
      style="display:block;width:100%;max-width:1080px;aspect-ratio:16/9;background:#121927">
      <track kind="captions" src="ders.vtt?v=elio3" srclang="tr" label="Türkçe" default>
    </video>
    <div class="tools" aria-label="Video bölümleri">
      ${chapters.map(([start, title]) => {
        const time = Math.floor(start / 60) + ':' + String(Math.floor(start % 60)).padStart(2, '0');
        return `<button type="button" class="btn btn-sm" data-start="${start}">${time} · ${escape(title)}</button>`;
      }).join('')}
    </div>
    <details class="study-example"><summary>Finalde hangi başlıklar var?</summary>
      <p>Vize öncesinde başlayan yeni medya da kapsamda. A ve B vize çözümlerinden her gruba 5 soru gelecek. Sosyal İkilem, dijital medya okuryazarlığı ve Mutlu Binark, etik ve dil–kültür–iletişim gruplarının her biri için yaklaşık 5 soru bekleniyor. Sayılar bir iki soru değişebilir.</p>
      <p><strong>Kanal mı, gürültü mü?</strong> A kitapçığında matematiksel modelin odağı sorulduğunda yanıt kanaldı. B kitapçığında kanal seçeneklerde yoktu ve hoca gürültüyü seçti. Kanal iletinin geçtiği yol, gürültü iletimi bozan etkidir. Soruyu seçeneklerle birlikte oku.</p>
      <p><strong>Örnek olay</strong> Bir fotoğrafa gelen beğeniler seni tekrar uygulamaya çekiyorsa pekiştirmeyi, aynı etiketi kullananların ortak sesini düşünüyorsan katılımı, gönderilerin sırasını sorguluyorsan platformun gücünü anlat.</p>
    </details>
    <a class="btn" href="ders.mp4?v=elio3" download="Genel İletişim - Final.mp4">Videoyu indir</a>
    <a class="btn" href="#sinav">Denemeye geç</a>
  </section>`;
  const player = main.querySelector('video');
  const point = chapters[Number(section) - 1]?.[0];
  if (point) player.currentTime = point;
  main.querySelectorAll('[data-start]').forEach(button => {
    button.addEventListener('click', () => {
      player.currentTime = Number(button.dataset.start);
      player.focus();
    });
  });
}

function podcast() {
  main.innerHTML = `<section class="card lesson"><h2>Yolda final tekrarı · 17:10</h2>
    <p>Elio ile konu anlatımı ve beş soru. Her sorunun ardından cevabı düşünmek için üç saniyen var.</p>
    <audio id="yol" aria-label="Yolda final tekrarı" controls preload="metadata" style="width:100%" src="yol.mp3?v=elio3"></audio>
    <p><a class="btn btn-primary" href="yol.mp3?v=elio3" download="Genel İletişim - Yolda Final Tekrarı.mp3">Çevrimdışı dinlemek için MP3 indir</a></p>
    <h3>Kısa sesli tekrar</h3><p>Örneklerle kısa tekrar. Oynatmayı sen başlatırsın.</p>
    <audio controls preload="none" src="final-tekrar.mp3"></audio>
    <details><summary>Kısa tekrarın metni</summary>${study.audio.map(text => `<p>${escape(text)}</p>`).join('')}</details></section>`;
}

function harita() {
  main.innerHTML = `<section class="card"><h2>Kavram haritası</h2>
    <p>Bir örneği çözmek için önce mesajın nasıl verildiğini, sonra kimlere ulaştığını düşün.</p>
    <div class="grid-2">${lessons.map(lesson => `<div class="mod-box"><h3><a href="#anlatim/${lesson.id}">${escape(lesson.title)}</a></h3>
      ${lesson.map.map(([term, definition]) => `<details><summary>${escape(term)}</summary><p>${escape(definition)}</p></details>`).join('')}</div>`).join('')}</div></section>`;
}

function kartlar() {
  const matching = cards.filter(card => (filter === 'all' || card.lesson === filter) && (!onlyUnknown || !state.known[card.id]));
  cardIndex = matching.length ? (cardIndex + matching.length) % matching.length : 0;
  const card = matching[cardIndex];
  main.innerHTML = `<section class="card lesson"><h2>Bilgi kartları</h2>
    <div class="tools"><label>Konu <select id="card-filter"><option value="all">Tümü</option>
      ${lessons.map(lesson => `<option value="${lesson.id}" ${filter === lesson.id ? 'selected' : ''}>${escape(lesson.title)}</option>`).join('')}</select></label>
      <label><input type="checkbox" id="unknown" ${onlyUnknown ? 'checked' : ''}> Bilmediklerim</label>
    </div>
    ${card ? `<div class="study-example answer-card">
      <div class="tiny muted">${cardIndex + 1} / ${matching.length} ${state.known[card.id] ? ' · Biliniyor' : ''}</div>
      <p><strong>${escape(card.front)}</strong></p>
      ${revealed ? `<p>${escape(card.back)}</p>` : '<div><button class="btn btn-primary" type="button" data-action="flip">Cevabı aç</button></div>'}
      </div><div class="tools">
      <button class="btn" type="button" data-action="prev">← Önceki</button>
      <button class="btn" type="button" data-action="next">Sonraki →</button>
      ${revealed ? `<button class="btn btn-primary" type="button" data-known="${card.id}">${state.known[card.id] ? 'Tekrar listesine al' : 'Biliyorum'}</button>` : ''}
      </div>` : '<p>Bu seçimde tekrar edilecek kart kalmadı.</p>'}</section>`;
}

function sinav() {
  if (review) {
    main.innerHTML = `<section class="card lesson"><h2>Deneme sonucu</h2><p class="score">${review.correct} / ${review.items.length} doğru</p>
      <div class="tools"><button class="btn" type="button" data-action="new">Yeni deneme</button>
      ${review.wrong.length ? '<button class="btn btn-primary" type="button" data-action="retry">Yanlış ve boş soruları tekrar çöz</button>' : ''}</div>
      ${review.items.map((item, i) => `<details class="${review.answers[i] === item.correct ? 'correct' : 'incorrect'}">
        <summary>${i + 1}. ${escape(item.text)}</summary><p>Seçimin: ${escape(review.answers[i] || 'Boş')}</p>
        <p><strong>Doğru cevap:</strong> ${escape(item.correct)}</p><p>${escape(item.feedback)}</p>
        <a href="#anlatim/${item.lesson}">Konuya dön</a></details>`).join('')}</section>`;
    return;
  }
  if (!exam) {
    main.innerHTML = `<section class="card lesson"><h2>Final denemesi</h2><p>${escape(study.practiceNote)}</p>
      <div class="tools"><button class="btn btn-primary" type="button" data-action="start">Denemeyi başlat</button>
      <label>Konu testi <select id="topic-test"><option value="">Konu seç</option>
      ${lessons.map(lesson => `<option value="${lesson.id}">${escape(lesson.title)}</option>`).join('')}</select></label></div></section>`;
    return;
  }
  const item = exam.items[exam.index];
  main.innerHTML = `<section class="card lesson"><h2>${exam.index + 1}. soru <span class="muted">/ ${exam.items.length}</span></h2>
    <p>${escape(item.text)}</p>
    <form aria-label="Cevap seçenekleri">${item.choices.map((choice, index) => `<label class="quiz-choice">
      <input type="radio" name="answer" value="${index}" ${exam.answers[exam.index] === choice ? 'checked' : ''}> ${escape(choice)}</label>`).join('')}</form>
    <div class="tools">
      <button class="btn" type="button" data-action="back-question" ${exam.index === 0 ? 'disabled' : ''}>← Önceki</button>
      ${exam.index < exam.items.length - 1 ? '<button class="btn btn-primary" type="button" data-action="next-question">Sonraki →</button>' : ''}
      <button class="btn" type="button" data-action="grade">Denemeyi bitir</button>
      <span class="tiny muted">${exam.answers.filter(Boolean).length} cevaplandı</span>
    </div></section>`;
}

function startExam(items, scores = false) {
  exam = { items: items.map(item => ({ ...item, choices: shuffle(item.choices) })), answers: [], index: 0, scores };
  review = null;
  render(true);
}

function grade() {
  const wrong = exam.items.filter((item, i) => exam.answers[i] !== item.correct);
  const correct = exam.items.length - wrong.length;
  if (exam.scores) {
    state.best = Math.max(state.best ?? 0, Math.round(100 * correct / exam.items.length));
    persist();
  }
  review = { ...exam, correct, wrong };
  exam = null;
  render(true);
}

function ozet() {
  main.innerHTML = `<section class="card lesson"><h2>Sınav sabahı · Hızlı Özet</h2>
    <div class="tools"><button class="btn" type="button" data-action="print">Yazdır</button></div>
    ${lessons.map(lesson => `<h3>${escape(lesson.title)}</h3><ul>${lesson.summary.map(text => `<li>${escape(text)}</li>`).join('')}</ul>`).join('')}
    <div class="study-example"><strong>Son kontrol</strong><p>Her başlık için bir tanım, bir örnek ve karıştırılan bir kavramı kendi cümlenle söyle.</p></div></section>`;
}

const views = { rota, anlatim, video, podcast, harita, kartlar, sinav, ozet };

main.addEventListener('change', event => {
  const input = event.target;
  if (input.dataset.done) {
    state.done[input.dataset.done] = input.checked;
    persist();
    render();
    main.querySelector(`[data-done="${input.dataset.done}"]`)?.focus();
  }
  if (input.id === 'card-filter' || input.id === 'unknown') {
    const control = input.id;
    if (control === 'card-filter') filter = input.value;
    else onlyUnknown = input.checked;
    cardIndex = 0;
    revealed = false;
    render();
    document.getElementById(control)?.focus();
  }
  if (input.id === 'topic-test' && input.value) startExam(shuffle(bank.filter(item => item.lesson === input.value)));
  if (input.name === 'answer' && exam) {
    exam.answers[exam.index] = exam.items[exam.index].choices[Number(input.value)];
    const label = main.querySelector('.tools .tiny');
    label.textContent = `${exam.answers.filter(Boolean).length} cevaplandı`;
  }
});

main.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.known) {
    state.known[button.dataset.known] = !state.known[button.dataset.known];
    persist();
    if (!onlyUnknown) cardIndex += 1;
    revealed = false;
    render();
    main.querySelector('[data-action="flip"]')?.focus();
    return;
  }
  switch (button.dataset.action) {
    case 'flip':
      revealed = true;
      render();
      main.querySelector('[data-known]')?.focus();
      break;
    case 'prev': case 'next':
      cardIndex += button.dataset.action === 'prev' ? -1 : 1;
      revealed = false;
      render();
      main.querySelector(`[data-action="${button.dataset.action}"]`)?.focus();
      break;
    case 'start': {
      const selection = Object.entries(study.practiceMix).flatMap(([id, count]) =>
        shuffle(bank.filter(item => item.lesson === id)).slice(0, count));
      startExam(shuffle(selection), true);
      break;
    }
    case 'next-question': case 'back-question':
      exam.index += button.dataset.action === 'next-question' ? 1 : -1;
      render(true);
      break;
    case 'grade': grade(); break;
    case 'retry': startExam(shuffle(review.wrong)); break;
    case 'new': review = null; render(true); break;
    case 'print': window.print(); break;
  }
});

document.querySelector('#theme').addEventListener('click', () => {
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  persist();
  showTheme();
});
window.addEventListener('hashchange', () => {
  window.scrollTo(0, 0);
  render(true);
});
showTheme();
render();
