/**
 * Akıllı Bilgi Kartları (Flashcards) bileşeni
 * Masaüstü klavye kısayolları (Boşluk, ←, →) + Mobil dokunmatik kaydırma (Swipe) desteklidir.
 */

import { esc, shuffleArray } from '../utils.js';

export function createFlashcardsController(container, ctx) {
  let modFilter = 'all';
  let unknownOnly = false;
  let deck = [];
  let index = 0;
  let flipped = false;
  let hintShown = false;
  let initialized = false;
  let touchStartX = null;

  function ensureShell() {
    if (initialized) return;
    initialized = true;
    container.innerHTML = `
      <div class="card">
        <div class="pill-bar" id="fcPills"></div>
        <div style="display:flex; flex-wrap:wrap; gap:8px; align-items:center; justify-content:space-between;">
          <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
            <button class="btn btn-sm" id="fcUnknownBtn" type="button">🎯 Sadece Bilmediklerim</button>
            <button class="btn btn-sm" id="fcShuffleBtn" type="button">🔀 Karıştır</button>
            <span class="small muted" id="fcCounter">0 / 0</span>
          </div>
          <span class="tiny muted">Dokun: Çevir • Sola Kaydır (←): Tekrar • Sağa Kaydır (→): Bildim</span>
        </div>
      </div>

      <div class="fc-stage">
        <div id="fcCard" class="fc-card">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
            <span id="fcSideLabel" class="fc-side-label badge badge-accent"></span>
            <span id="fcTopic" class="tiny muted"></span>
          </div>
          <div id="fcMain" class="fc-main"></div>
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
            <span id="fcHint" class="small muted"></span>
            <span id="fcSource" class="tiny muted"></span>
          </div>
        </div>

        <div class="fc-actions">
          <button class="btn" id="fcPrev" type="button">◀ Önceki</button>
          <button class="btn" id="fcHintBtn" type="button">💡 İpucu</button>
          <button class="btn" id="fcAgain" type="button" style="border-color:var(--warning); color:var(--warning);">🔁 Tekrar Et</button>
          <button class="btn btn-ok" id="fcKnow" type="button">✅ Bildim</button>
          <button class="btn" id="fcNext" type="button">Sonraki ▶</button>
        </div>
      </div>
    `;

    const card = container.querySelector('#fcCard');
    card.addEventListener('click', flip);
    card.addEventListener('touchstart', (e) => {
      if (e.touches.length === 1) touchStartX = e.touches[0].clientX;
    }, { passive: true });
    card.addEventListener('touchend', (e) => {
      if (touchStartX === null || !e.changedTouches.length) return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      touchStartX = null;
      if (Math.abs(dx) > 65) {
        if (dx > 0) mark(true);
        else mark(false);
      }
    }, { passive: true });

    container.querySelector('#fcUnknownBtn').addEventListener('click', () => {
      unknownOnly = !unknownOnly;
      index = 0;
      rebuildDeck();
    });
    container.querySelector('#fcShuffleBtn').addEventListener('click', () => {
      deck = shuffleArray(deck);
      index = 0;
      flipped = false;
      hintShown = false;
      renderCard();
    });
    container.querySelector('#fcPrev').addEventListener('click', prev);
    container.querySelector('#fcNext').addEventListener('click', next);
    container.querySelector('#fcHintBtn').addEventListener('click', (e) => {
      e.stopPropagation();
      hintShown = true;
      renderCard();
    });
    container.querySelector('#fcAgain').addEventListener('click', () => mark(false));
    container.querySelector('#fcKnow').addEventListener('click', () => mark(true));

    if (window.__tarFcKeyHandler) {
      document.removeEventListener('keydown', window.__tarFcKeyHandler);
    }
    window.__tarFcKeyHandler = (e) => {
      if (!container.classList.contains('active')) return;
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (e.code === 'Space') { e.preventDefault(); flip(); }
      else if (e.code === 'ArrowRight') { e.preventDefault(); mark(true); }
      else if (e.code === 'ArrowLeft') { e.preventDefault(); mark(false); }
    };
    document.addEventListener('keydown', window.__tarFcKeyHandler);
  }

  function renderPills() {
    const wrap = container.querySelector('#fcPills');
    wrap.innerHTML = '';
    const items = [
      { id: 'all', label: 'Tüm Kartlar' },
      ...ctx.modules.map((m) => ({ id: m.id, label: `Modül ${m.order}` }))
    ];
    items.forEach((item) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pill' + (modFilter === item.id ? ' active' : '');
      btn.textContent = item.label;
      btn.addEventListener('click', () => setModuleFilter(item.id));
      wrap.appendChild(btn);
    });
    container.querySelector('#fcUnknownBtn').classList.toggle('btn-primary', unknownOnly);
  }

  function rebuildDeck() {
    const mods = modFilter === 'all' ? ctx.modules : ctx.modules.filter((m) => m.id === modFilter);
    let cards = mods.flatMap((m) => (m.flashcards || []).map((f) => ({ ...f, modOrder: m.order })));
    if (unknownOnly) cards = cards.filter((c) => !ctx.state.fcKnown[c.id]);
    deck = cards;
    if (index >= deck.length) index = 0;
    flipped = false;
    hintShown = false;
    renderPills();
    renderCard();
  }

  function renderCard() {
    const cardEl = container.querySelector('#fcCard');
    if (!deck.length) {
      container.querySelector('#fcCounter').textContent = '0 / 0';
      container.querySelector('#fcSideLabel').textContent = 'TEBRİKLER 🎉';
      container.querySelector('#fcTopic').textContent = '';
      container.querySelector('#fcMain').textContent = 'Bu filtrede bilinmeyen kart kalmadı! Tüm kartları tekrar görmek için "Sadece Bilmediklerim" filtresini kapatabilirsin.';
      container.querySelector('#fcHint').textContent = '';
      container.querySelector('#fcSource').textContent = '';
      cardEl.classList.remove('flipped');
      return;
    }

    const c = deck[index];
    const isKnown = !!ctx.state.fcKnown[c.id];
    container.querySelector('#fcCounter').textContent = `Kart ${index + 1} / ${deck.length}${isKnown ? ' • ✅ Bildiğin kart' : ''}`;
    container.querySelector('#fcTopic').textContent = `Modül ${c.modOrder} • ${c.topic}`;
    cardEl.classList.toggle('flipped', flipped);

    const sideLabel = container.querySelector('#fcSideLabel');
    if (!flipped) {
      sideLabel.className = 'fc-side-label badge badge-accent';
      sideLabel.textContent = 'SORU / KAVRAM (Çevirmek için dokun)';
      container.querySelector('#fcMain').textContent = c.front;
      container.querySelector('#fcHint').textContent = hintShown && c.hint ? `💡 İpucu: ${c.hint}` : '';
    } else {
      sideLabel.className = 'fc-side-label badge badge-ok';
      sideLabel.textContent = 'CEVAP';
      container.querySelector('#fcMain').textContent = c.back;
      container.querySelector('#fcHint').textContent = '';
    }
    container.querySelector('#fcSource').textContent = c.source || '';
  }

  function flip() { if (!deck.length) return; flipped = !flipped; renderCard(); }
  function next() { if (!deck.length) return; index = (index + 1) % deck.length; flipped = false; hintShown = false; renderCard(); }
  function prev() { if (!deck.length) return; index = (index - 1 + deck.length) % deck.length; flipped = false; hintShown = false; renderCard(); }

  function mark(known) {
    if (!deck.length) return;
    const c = deck[index];
    if (known) ctx.state.fcKnown[c.id] = true;
    else delete ctx.state.fcKnown[c.id];
    ctx.onSave();
    ctx.onDashboardSync();
    if (unknownOnly && known) rebuildDeck();
    else next();
  }

  function setModuleFilter(id) {
    ensureShell();
    modFilter = id;
    index = 0;
    rebuildDeck();
  }

  return {
    render() {
      ensureShell();
      rebuildDeck();
    },
    setModuleFilter
  };
}
