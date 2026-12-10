import { esc, formatDuration as time } from '../utils.js';

const languages = { TR: 'Türkçe', EN: 'İngilizce', ES: 'İspanyolca', ZH: 'Çince' };
const normalize = (s) => s.toLocaleLowerCase('tr').normalize('NFD').replace(/\p{M}/gu, '').replaceAll('ı', 'i');
const list = (items) => items.map((item) => `<li>${esc(item)}</li>`).join('');

export function renderPractice(container, { course, modules, state, onSave }) {
  if (!modules.length) {
    container.innerHTML = '<p class="card">Henüz uygulama eklenmedi.</p>';
    return;
  }
  const base = `#${course.courseId}/${course.periodId}`;
  const link = (m) => `${base}/${m.id}`;
  const requested = location.hash.split('/')[2];
  const lesson = modules.find(m => m.id === requested)
    || modules.find(m => m.id === state.practiceTopic)
    || modules.find(m => !state.checklist[m.id]) || modules[0];
  const index = modules.indexOf(lesson);
  const clips = lesson.clips || [];
  const files = course.files.filter(f => lesson.files.includes(f.id));
  const saved = state.practiceSteps?.[lesson.id];
  let step = Number.isInteger(saved) && lesson.steps[saved] ? saved : 0;
  let current = step ? (lesson.stepClips?.[step] ?? 0) : 0;
  const $ = (selector) => container.querySelector(selector);

  // Give the first lesson a shareable URL so Back restores the actual previous topic.
  if (location.hash !== link(lesson)) history.replaceState(history.state, '', link(lesson));
  onSave({ practiceTopic: lesson.id });
  document.title = `${lesson.title} | ${course.title}`;
  container.innerHTML = `
    <div class="practice-layout">
      <aside class="card practice-index">
        <div class="lesson-count" role="status"></div>
        <details class="topic-menu">
          <summary>Konular · ${index + 1} / ${modules.length}</summary>
          <nav aria-label="Uygulamalar">
            <input type="search" placeholder="Konu veya araç ara" aria-label="Konu veya araç ara">
            <ol>${modules.map((m,i) => `<li><a class="practice-topic" href="${esc(link(m))}" ${m === lesson ? 'aria-current="page"' : ''}>
              <span class="practice-topic-number">${String(i+1).padStart(2,'0')}</span>${esc(m.title)}<span class="practice-topic-status"></span>
            </a></li>`).join('')}</ol>
            <p class="no-results" hidden>Bu aramayla eşleşen konu yok.</p>
          </nav>
        </details>
        <details class="practice-project"><summary>Bitirme uygulaması</summary>
          <h3>${esc(course.project.title)}</h3><p>${esc(course.project.task)}</p><ul>${list(course.project.checks)}</ul>
        </details>
      </aside>
      <article class="card practice-lesson" aria-labelledby="practiceLessonTitle">
        <header>
          <p class="practice-position">${esc(course.periodLabel)} / ${index + 1} / ${modules.length} · ${esc(lesson.minutes)} dk uygulama</p>
          <h2 id="practiceLessonTitle">${esc(lesson.title)}</h2>
          <p>${esc(lesson.outcome)}</p>
          <div class="lesson-links">
            <button type="button" data-jump>Uygulamaya geç ↓</button>
            <button type="button" data-share>Bağlantıyı kopyala</button>
          </div>
        </header>
        <div class="guided">
          ${clips.length ? `<section class="watch" aria-label="Eğitim videosu">
            <div class="screen"></div>
            <div class="clip-caption"><span></span><button type="button" data-full hidden>Videoyu baştan aç</button><a target="_blank" rel="noopener">YouTube’da aç ↗</a></div>
            <div class="clip-list" aria-label="Video bölümleri">${clips.map((c,i)=>`<button type="button" data-clip="${i}">${esc(c.title)} <small>${esc(c.language)} · ${time(c.end-c.start)}</small></button>`).join('')}</div>
          </section>` : ''}
          <section class="materials">
            <h3>Başlamadan önce</h3><p>${esc(lesson.setup || lesson.concept)}</p>
            ${files.length ? `<div class="downloads">${files.map(f=>`<a href="${esc(f.path)}" download>↓ ${esc(f.label)}</a>`).join('')}</div>` : ''}
          </section>
          <section class="walk">
            <h3 tabindex="-1" aria-live="polite"></h3>
            <p class="instruction"></p>
            <div class="step-actions">
              <button class="btn" data-prev>Geri</button>
              ${clips.length ? '<button class="btn" data-replay>İlgili bölümü izle</button>' : ''}
              <button class="btn btn-primary" data-next></button>
            </div>
            <details><summary>Bende farklı görünüyor</summary><p>${esc(lesson.fix)}</p></details>
            <details><summary>Tüm adımlar ve mantığı</summary><p>${esc(lesson.concept)}</p><ol class="practice-steps">${list(lesson.steps)}</ol></details>
          </section>
        </div>
        <section class="result" tabindex="-1"><h3>Sonucunu kontrol et</h3><ul class="practice-checks">${list(lesson.checks)}</ul></section>
        <section class="practice-recall">
          <h3>Bakmadan tekrar et</h3><p>${esc(lesson.recall.task)}</p>
          <button class="btn" aria-pressed="false" data-recall>Adımları gizle</button>
          <details><summary>İpucu</summary><p>${esc(lesson.recall.hint)}</p></details>
        </section>
        <details class="practice-sources"><summary>Adobe kılavuzları</summary>
          <ul>${lesson.sources.map(s=>`<li><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.label)} ↗</a></li>`).join('')}</ul>
        </details>
        <footer class="practice-footer">
          <label class="practice-complete"><input type="checkbox" ${state.checklist[lesson.id]?'checked':''}> Uyguladım</label>
          <div class="practice-pagination">
            <button class="btn" data-topics>Konular ↑</button>
            ${index ? `<a class="btn" href="${esc(link(modules[index-1]))}">← Önceki konu</a>` : ''}
            ${modules[index+1] ? `<a class="btn btn-primary" href="${esc(link(modules[index+1]))}">Sonraki konu →</a>` : `<a class="btn" href="#${esc(course.courseId)}">Derse dön</a>`}
          </div>
        </footer>
      </article>
    </div>`;

  $('[data-jump]').onclick = () => {
    if ($('.guided').hidden) $('[data-recall]').click();
    $('.materials').scrollIntoView({block:'start'});
    $('.walk h3').focus({preventScroll:true});
  };
  $('[data-share]').onclick = async (event) => {
    const button = event.currentTarget;
    try {
      await navigator.clipboard.writeText(location.href);
      button.textContent = 'Bağlantı kopyalandı';
    } catch {
      window.prompt('Konu bağlantısını kopyala', location.href);
    }
  };

  const menu = $('.topic-menu');
  menu.open = matchMedia('(min-width:769px)').matches;
  $('[data-topics]').onclick = () => {
    menu.open = true;
    menu.querySelector('input').focus({preventScroll:true});
    menu.scrollIntoView({block:'start'});
  };
  const rows = [...menu.querySelectorAll('li')];
  $('input[type=search]').oninput = (e) => {
    const query = normalize(e.target.value.trim());
    rows.forEach((row,i)=>{
      const m = modules[i];
      row.hidden = !normalize([m.title,m.keywords,...m.steps].join(' ')).includes(query);
    });
    $('.no-results').hidden = rows.some(row=>!row.hidden);
  };
  function progress() {
    const n = modules.filter(m=>state.checklist[m.id]).length;
    $('.lesson-count').textContent = `${n} / ${modules.length} tamamlandı`;
    rows.forEach((row,i)=>{
      row.querySelector('.practice-topic-status').textContent = state.checklist[modules[i].id] ? '✓' : '';
    });
  }
  $('.practice-complete input').onchange = e => {
    onSave({ practiceTopic:lesson.id, checklist: { [lesson.id]: e.target.checked } });
    progress();
  };

  function selectClip(i, play = false, full = false) {
    const c = clips[i];
    if (!c || !/^[\w-]{11}$/.test(c.id)) return;
    current = i;
    const screen = $('.screen');
    const title = `${c.title} · ${languages[c.language]}`;
    $('.clip-caption span').textContent = full
      ? `${languages[c.language]} · İlgili bölüm ${time(c.start)}`
      : `${languages[c.language]} · ${time(c.start)}–${time(c.end)}`;
    const restart = $('[data-full]');
    restart.hidden = !play || full || !c.start;
    restart.onclick = () => selectClip(i,true,true);
    $('.clip-caption a').href = `https://www.youtube.com/watch?v=${c.id}&t=${c.start}s`;
    container.querySelectorAll('[data-clip]').forEach((button,n)=>{
      button.setAttribute('aria-pressed',String(n===i));
    });
    if (!play) {
      $('.clip-caption a').textContent = 'YouTube’da aç ↗';
      screen.innerHTML = `<button class="cover" aria-label="Oynat · ${esc(title)}">
        <img alt="" loading="lazy" src="https://i.ytimg.com/vi/${c.id}/hqdefault.jpg">
        <span>▶  ${esc(c.title)}</span></button>`;
      screen.querySelector('button').onclick = () => selectClip(i,true);
      return;
    }
    const frame = document.createElement('iframe');
    frame.title = title;
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.allowFullscreen = true;
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    const params = new URLSearchParams({ start:c.start, end:c.end, autoplay:1, playsinline:1, rel:0, hl:'tr', cc_lang_pref:'tr' });
    if (full) { params.delete('start'); params.delete('end'); }
    frame.src = `https://www.youtube-nocookie.com/embed/${c.id}?${params}`;
    screen.replaceChildren(frame);
    $('.clip-caption a').textContent = 'Açılmıyorsa YouTube’da izle ↗';
  }
  container.querySelectorAll('[data-clip]').forEach(button=>{
    button.onclick = () => {
      selectClip(Number(button.dataset.clip),true);
      screenInView();
    };
  });
  function screenInView() {
    if ($('.screen').getBoundingClientRect().top < 0) $('.screen').scrollIntoView({block:'center'});
  }
  if (clips.length) $('[data-replay]').onclick = () => {
    selectClip(lesson.stepClips[step],true);
    $('.screen').scrollIntoView({block:'center'});
  };
  function showStep() {
    $('.walk h3').textContent = `Birlikte yap · ${step+1} / ${lesson.steps.length}`;
    $('.instruction').textContent = lesson.steps[step];
    $('[data-prev]').disabled = step===0;
    $('[data-next]').textContent = step+1===lesson.steps.length ? 'Sonucu kontrol et' : 'Sonraki adım →';
  }
  function move(delta) {
    if (step+delta === lesson.steps.length) return $('.result').focus();
    step += delta;
    onSave({practiceTopic:lesson.id,practiceSteps:{[lesson.id]:step}});
    if (clips.length && current!==lesson.stepClips[step]) selectClip(lesson.stepClips[step]);
    showStep();
    $('.walk h3').focus({preventScroll:true});
    $('.walk').scrollIntoView({block:'nearest'});
  }
  $('[data-prev]').onclick = () => move(-1);
  $('[data-next]').onclick = () => move(1);
  $('[data-recall]').onclick = e => {
    const hide = !$('.guided').hidden;
    if (hide && clips.length) selectClip(current);
    $('.guided').hidden = hide;
    e.currentTarget.setAttribute('aria-pressed',String(hide));
    e.currentTarget.textContent = hide ? 'Adımları göster' : 'Adımları gizle';
    $(hide ? '.practice-recall' : '.walk').scrollIntoView({block:'center'});
  };
  progress();
  selectClip(current);
  showStep();
}
