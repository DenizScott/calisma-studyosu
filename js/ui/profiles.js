/**
 * Giriş / Kullanıcı Profili Seçim Ekranı ("Kim Çalışıyor?")
 * Şifresiz, hızlı, her kullanıcıya ayrı ilerleme alanı sunan Netflix-tarzı giriş ekranı.
 */

import { esc } from '../utils.js';
import {
  AVATAR_OPTIONS,
  listProfiles,
  createProfile,
  deleteProfile,
  setActiveProfileId,
  getProfileSummary
} from '../storage.js';

export function renderProfileGate(container, { onSelected }) {
  let selectedAvatar = AVATAR_OPTIONS[0];
  let showCreateForm = false;

  function draw() {
    const profiles = listProfiles();
    const forceForm = profiles.length === 0 || showCreateForm;

    container.innerHTML = `
      <div class="profile-gate-wrap">
        <div class="card profile-hero-card">
          <div style="text-align:center; margin-bottom:20px;">
            <span class="badge badge-high">ÇALIŞMA STÜDYOSU</span>
            <h1 style="margin:10px 0 6px; font-size:26px;">Kim Çalışıyor?</h1>
            <p class="small muted" style="margin:0;">
              Kendi kullanıcı profilini seç veya yeni profil oluştur. Her kullanıcının izlediği videolar, bildiği kartlar ve deneme puanları ayrı tutulur.
            </p>
          </div>

          ${profiles.length ? `
            <div class="profile-grid" id="profileCardsGrid"></div>
            <div style="text-align:center; margin-top:16px;">
              <button class="btn btn-accent" id="toggleCreateProfileBtn" type="button">
                ${forceForm && profiles.length ? '✕ Formu Gizle' : '＋ Yeni Kullanıcı Oluştur'}
              </button>
            </div>
          ` : ''}

          ${forceForm ? `
            <form id="createProfileForm" class="profile-create-box" style="${profiles.length ? 'margin-top:18px;' : ''}">
              <h3 style="margin:0 0 10px;">${profiles.length ? 'Yeni Kullanıcı Profili' : 'İlk Profilini Oluştur ve Başla'}</h3>
              <label class="tiny muted" style="display:block; font-weight:700; margin-bottom:6px;">AVATAR SEÇ</label>
              <div class="avatar-picker" id="avatarPicker">
                ${AVATAR_OPTIONS.map((av) => `
                  <button type="button" class="avatar-opt ${av === selectedAvatar ? 'active' : ''}" data-av="${av}">${av}</button>
                `).join('')}
              </div>

              <label class="tiny muted" for="profileNameInput" style="display:block; font-weight:700; margin:14px 0 6px;">KULLANICI ADI</label>
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                <input
                  id="profileNameInput"
                  type="text"
                  maxlength="28"
                  required
                  autocomplete="off"
                  class="search-input"
                  style="flex:1; min-width:200px; max-width:none;"
                  placeholder="Örn: Ali, Ece, Mert..."
                />
                <button type="submit" class="btn btn-primary">Oluştur &amp; Giriş Yap →</button>
              </div>
              <div id="profileErr" class="tiny" style="color:var(--danger); margin-top:6px;"></div>
            </form>
          ` : ''}

          <div class="tiny muted" style="text-align:center; margin-top:18px;">
            🔒 Şifre gerekmez; profiller yalnızca bu cihazdaki tarayıcıda saklanır, dışarıya veri gönderilmez.
          </div>
        </div>
      </div>
    `;

    const grid = container.querySelector('#profileCardsGrid');
    if (grid) {
      profiles.forEach((prof) => {
        const sum = getProfileSummary(prof.id);
        const item = document.createElement('div');
        item.className = 'profile-card';
        item.innerHTML = `
          <button type="button" class="profile-del-btn" title="Profili sil" aria-label="Profili sil">✕</button>
          <div class="profile-avatar">${esc(prof.avatar)}</div>
          <div class="profile-name">${esc(prof.name)}</div>
          <div class="tiny muted">${sum.knownCards} kart • ${sum.exams} deneme</div>
        `;
        item.addEventListener('click', () => {
          setActiveProfileId(prof.id);
          onSelected(prof);
        });
        item.querySelector('.profile-del-btn').addEventListener('click', (e) => {
          e.stopPropagation();
          if (!confirm(`"${prof.name}" profili ve kayıtlı ilerlemesi silinsin mi?`)) return;
          deleteProfile(prof.id);
          draw();
        });
        grid.appendChild(item);
      });
    }

    const toggleBtn = container.querySelector('#toggleCreateProfileBtn');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        showCreateForm = !showCreateForm;
        draw();
      });
    }

    container.querySelectorAll('.avatar-opt').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedAvatar = btn.dataset.av;
        container.querySelectorAll('.avatar-opt').forEach((b) => b.classList.toggle('active', b === btn));
      });
    });

    const form = container.querySelector('#createProfileForm');
    if (form) {
      const inp = form.querySelector('#profileNameInput');
      if (profiles.length === 0) setTimeout(() => inp?.focus(), 60);
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        try {
          const prof = createProfile(inp.value, selectedAvatar);
          onSelected(prof);
        } catch (err) {
          form.querySelector('#profileErr').textContent = err.message;
        }
      });
    }
  }

  draw();
}
