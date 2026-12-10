# AGENTS.md — Çalışma Stüdyosu (Codex Continuation Guide)

> This repository is an open, modular, zero-build, mobile-first static web application deployed on **GitHub Pages** (branch `main`, root `/`, `.nojekyll` enabled). Read this guide completely before making changes.

---

## 1. Project Overview & Tech Stack

- **Purpose:** Interactive university exam-prep studio organized as **Course → Period (Vize / Final) → Study Tools**, built so multiple courses (e.g. `TAR 2002 Atatürk İlkeleri ve İnkılap Tarihi`, upcoming `Genel İletişim`, etc.) and periods can be added purely via JSON + media files.
- **Tech Stack:**
  - Pure HTML5 + CSS3 + Vanilla ES6 Modules (`<script type="module" src="js/main.js?v=2.6">`) — **no bundler, no npm dependencies, no backend**.
  - **PWA Ready:** `manifest.webmanifest` + `assets/icon.svg` (mobile "Add to Home Screen").
  - **State Persistence:** Isolated per-device `localStorage` (`calisma_studyosu_<periodId>_v2` and `calisma_studyosu_theme_v2`). There is intentionally **no login/profile gate** because each user's progress stays local on their own browser/device unless a real backend is requested later.
  - **Audio/Video:** Native `<audio>` (with `MediaSession API` lock-screen controls) and `<video>` (`720p H.264 MP4` + Turkish `WebVTT` `.vtt` subtitles + interactive chapter-jump buttons).

---

## 2. Repository Structure & File Roles

```text
.
├── .gitignore
├── .nojekyll                      # Disables Jekyll processing on GitHub Pages
├── AGENTS.md                      # This Codex instruction & architecture guide
├── README.md                      # Public repo documentation
├── index.html                     # App shell, 3-level nav bars, mobile bottom bar, cache-busting (?v=2.6)
├── manifest.webmanifest           # PWA manifest
├── assets/
│   └── icon.svg                   # App icon (note: iOS Safari prefers an additional 180x180 PNG)
├── css/
│   └── styles.css                 # Theme tokens (:root & [data-theme="dark"]), responsive layouts, print styles
├── js/
│   ├── main.js                    # Hash router (#home, #<courseId>, #<courseId>/<periodId>), controller mount
│   ├── dataLoader.js              # Cached fetch wrapper for manifest.json, period JSONs, and module JSONs
│   ├── storage.js                 # localStorage persistence (theme, checklists, media watched/listened, cards, quizzes)
│   ├── utils.js                   # esc() HTML sanitizer, shuffleArray(), formatDuration()
│   └── ui/
│       ├── home.js                # Course portal (#home) and Period picker (#<courseId>)
│       ├── dashboard.js           # Study roadmap checklist, mastery bars, quick actions
│       ├── video.js               # 720p MP4 study video studio, VTT captions, 1x–2x speed, chapter-jump
│       ├── podcast.js             # Two-voice MP3 player, MediaSession lock-screen, 1x–2x speed, transcript
│       ├── mindmap.js             # Collapsible mindmap, comparison tables, timeline + live Turkish search
│       ├── flashcards.js          # Flip cards, keyboard shortcuts (Space/Arrows), mobile touch swipe, unknown-only filter
│       ├── quiz.js                # Module practice (instant feedback) + timed 20Q/30m optical-grid final simulator
│       ├── cheat.js               # Printable 10-minute exam-morning summary
│       └── practice.js            # Practical lessons with files, recall prompts, and local progress
├── data/
│   ├── manifest.json              # Top-level registry of courses and their periods
│   └── tar2002/
│       ├── final.json             # Final Dönemi config (loads mod1..mod4)
│       ├── vize.json              # Vize Dönemi config (loads mod1..mod2)
│       ├── mod1.json              # Module 1 data (Sunum 1–3, vize_oncesi, 25 cards, 25 MCQs)
│       ├── mod2.json              # Module 2 data (Sunum 4–5, vize_oncesi, 22 cards, 22 MCQs)
│       ├── mod3.json              # Module 3 data (Sunum 7–8, vize_sonrasi, 28 cards, 28 MCQs)
│       └── mod4.json              # Module 4 data (Sunum 9–11, vize_sonrasi, 30 cards, 30 MCQs)
├── audio/
│   └── tar2002/
│       ├── 01_Osmanli_Islahat_Savaslar.mp3        (~15:16, 48kbps mono)
│       ├── 02_Ataturk_Samsun_Kongreler.mp3        (~14:57, 48kbps mono)
│       ├── 03_TBMM_Sevr_Cepheler_Lozan.mp3        (~16:01, 48kbps mono)
│       └── 04_Inkilaplar_Ekonomi_Dis_Politika.mp3 (~15:15, 48kbps mono)
└── video/
    └── tar2002/
        ├── 01_Osmanli_Islahat_Savaslar.{mp4,vtt}        (~16:01, 16 slides)
        ├── 02_Ataturk_Samsun_Kongreler.{mp4,vtt}        (~15:16, 15 slides)
        ├── 03_TBMM_Sevr_Cepheler_Lozan.{mp4,vtt}        (~15:38, 16 slides)
        └── 04_Inkilaplar_Ekonomi_Dis_Politika.{mp4,vtt} (~16:30, 17 slides)
```

---

## 3. Navigation & Routing Architecture

`js/main.js` manages a clean 2-level hash router + 3rd-level in-studio tab switcher:

1. **`#home` (or empty hash):** Calls `renderCoursesHome()` from `js/ui/home.js`. Renders top-level course bar (`#courseNavBar`) and course cards from `data/manifest.json`.
2. **`#<courseId>` (e.g. `#tar2002`):** Calls `renderPeriodPicker()` from `js/ui/home.js`. Shows the period bar (`#periodNavBar`: e.g. `Final Dönemi`, `Vize Dönemi`) and large period cards.
3. **`#<courseId>/<periodId>` (e.g. `#tar2002/final`):** Loads `period.courseFile` and its `modules[]` via `loadPeriodBundle()`, initializes `ctx`, mounts all 7 UI tabs (`dashboard`, `video`, `podcast`, `mindmap`, `flashcards`, `quiz`, `cheat`), and shows `.desktop-tabs` (on desktop) / `.mobile-nav.visible` (on `<= 768px` mobile).

**Important UI Note:** Whenever switching routes (`showPortalHome`, `showCoursePeriods`, `showPeriodStudio`), `stopActiveMedia()` pauses any playing `<audio>`/`<video>` so media never plays in the background across courses/periods.

---

## 4. Exact JSON Data Schemas (How to Add a Course or Period)

### A) `data/manifest.json`
```json
{
  "appName": "Çalışma Stüdyosu",
  "appSubtitle": "Ders & Dönem Bazlı İnteraktif Sınav Hazırlık Platformu",
  "version": "2.0.0",
  "courses": [
    {
      "id": "tar2002",
      "code": "TAR 2002",
      "name": "Atatürk İlkeleri ve İnkılap Tarihi",
      "fullTitle": "TAR 2002 Atatürk İlkeleri ve İnkılap Tarihi",
      "icon": "🏛️",
      "description": "...",
      "periods": [
        {
          "id": "final",
          "label": "Final Dönemi",
          "badge": "Aktif • Tüm Dönem (Sunum 1–11)",
          "description": "...",
          "courseFile": "data/tar2002/final.json"
        }
      ]
    }
  ]
}
```
> Adding a second entry in `courses` (e.g. `"id": "genel_iletisim"`) automatically adds its pill tab in `#courseNavBar` and its card on `#home` with zero JS changes.

### B) Period Definition (`data/<courseId>/<periodId>.json`)
```json
{
  "id": "tar2002_final",
  "courseId": "tar2002",
  "periodId": "final",
  "periodLabel": "Final Dönemi",
  "code": "TAR 2002",
  "title": "TAR 2002 Atatürk İlkeleri ve İnkılap Tarihi",
  "subtitle": "...",
  "exam": {
    "label": "FİNAL DÖNEMİ",
    "dateText": "11 Aralık 2026 • Saat 11:30",
    "questionCount": 20,
    "durationMinutes": 30,
    "penaltyFree": true,
    "note": "..."
  },
  "roadmap": [
    {
      "id": "s1",
      "title": "...",
      "sub": "...",
      "targetTab": "video | podcast | mindmap | flashcards | quiz | cheat",
      "targetModule": "mod3"
    }
  ],
  "modules": ["data/tar2002/mod1.json", "..."]
}
```
> `id` in the period JSON is used as the `localStorage` key (`calisma_studyosu_<id>_v2`), so keep it globally unique across courses and periods!

### C) Module Schema (`data/<courseId>/modN.json`)
Each module JSON follows this exact structure:
- **Metadata:** `id` (`"mod1"`), `order` (`1`), `priority` (`"vize_sonrasi"` | `"vize_oncesi"`), `title`, `subtitle`, `source_pdfs` (`[...]`), `estimated_minutes` (int).
- **Audio:** `audio_file` (`"audio/<course>/<file>.mp3"`), `duration_sec` (float), `duration_label` (`"15:16"`), `podcast_title`, `podcast_script` (`[{"speaker": "Ahmet" | "Emel", "text": "..."}]`).
- **Video:** `video`:
  - `video_title`, `video_file` (`"video/<course>/<file>.mp4"`), `vtt_file` (`"video/<course>/<file>.vtt"`), `video_duration_sec`, `video_duration_label`, `video_size_bytes`,
  - `chapters`: `[{"index": 1, "title": "...", "start_sec": 0.0, "time_label": "0:00"}]`.
- **Visual Study Aids:**
  - `mindmap`: `{"root": "...", "branches": [{"title": "...", "tag": "...", "nodes": [{"label": "...", "detail": "...", "source": "..."}]}]}`
  - `timeline`: `[{"date": "...", "title": "...", "detail": "...", "importance": "high" | "normal", "source": "..."}]`
  - `comparison_tables`: `[{"title": "...", "subtitle": "...", "headers": [...], "rows": [[...]]}]`
  - `key_cheat_points`: `[{"label": "...", "text": "...", "trap": "..."}]`
- **Active Recall & Testing:**
  - `flashcards`: `[{"id": "m1_fc1", "topic": "...", "front": "...", "back": "...", "hint": "...", "source": "..."}]` (keep IDs unique across all modules in a period!)
  - `questions`: `[{"id": "m1_q1", "topic": "...", "question": "...", "options": ["A) ...", "B) ...", "C) ...", "D) ...", "E) ..."], "correctIndex": 0..4, "explanation": "...", "source": "..."}]` (5 options, balanced `correctIndex` distribution).

---

### D) Practical Courses

Set `"format": "practice"` on the course in `data/manifest.json` and keep the usual course → period route. A practical period uses `modules[]`, a `project` with `title`, `task`, and `checks[]`, and a `files[]` list with `id`, `label`, and a repository-relative `path`. Each module defines `id`, `order`, `title`, `minutes`, `outcome`, `concept`, `files[]` (file IDs), `steps[]`, `checks[]`, `fix`, `recall` (`task` and `hint`), and `sources[]` (`label` and `url`).

The practical viewer stores topic completion in the period's existing localStorage checklist. GİT 305 İki Boyutlu Tasarım registers Premiere Pro and After Effects as separate sections in one course. Practice topics use shareable #course/period/topic links. Keep topic IDs stable. Each topic has setup text, search keywords, and clips with a YouTube video ID, title, language, and start and end in seconds. The stepClips array maps each step to a zero-based clip index. Use published footage and original publisher thumbnails. Load only one embedded player on demand and keep a timestamped external link available. Period IDs for localStorage are stable when moving a section. The manifest `redirects` map preserves published old routes. Use the section B and C schemas for exam-prep courses.

---

## 5. Media Generation Conventions (For Adding New Courses)

When generating audio/video for new courses:
- **Voices (`edge-tts`):** `tr-TR-AhmetNeural` & `tr-TR-EmelNeural` at rate `+5%`, normalized via `ffmpeg` (`loudnorm=I=-16:TP=-1.5:LRA=11`).
- **TTS Text Rules:** In spoken scripts (`long_podcast_script` and `video_slides[*].narration`), write out numbers, Roman numerals, dates, and acronyms in natural Turkish words (e.g., `"Birinci Dünya Savaşı"`, `"Türkiye Büyük Millet Meclisi"`, `"Montrö"`) so Turkish TTS never stumbles, and avoid empty filler ("Vay canına!", "İnanılmaz!"). On-screen slide text should keep standard compact notation (`1923`, `TBMM`, `I. İnönü`).
- **Encoding & Size Limits (GitHub Pages):**
  - Audio MP3: `24kHz mono 48kbps` (~5.5 MB for 15 min).
  - Video MP4: `1280x720`, `libx264 -tune stillimage -preset veryfast -crf 28 -r 2 -pix_fmt yuv420p -movflags +faststart` + `64kbps aac` (~9 MB for 16 min).
  - Hard GitHub file size limit: **100 MB per file** (recommended site total well under **1 GB**).

---

## 6. Styling, Mobile & Cache-Busting Rules

- **Theme Tokens:** Always use CSS variables in `css/styles.css` (`--bg`, `--surface`, `--surface-2`, `--border`, `--text`, `--muted`, `--primary`, `--accent`, `--success`, `--warning`, `--danger`) so both Light and Dark themes stay high-contrast.
- **Mobile Breakpoint (`@media (max-width: 768px)`):**
  - `.desktop-tabs` hides on mobile; `.mobile-nav.visible` shows as a fixed bottom 7-column bar (`grid-template-columns: repeat(7, minmax(0, 1fr))`).
  - **CRITICAL:** `.mobile-nav` MUST retain `display: none;` at base (desktop) scope so `.mobile-nav.visible` does NOT leak onto desktop viewports!
- **Cache-Busting on Deploy:** Whenever modifying `css/styles.css` or any `js/*.js` file, bump the `?v=...` query parameter on `css/styles.css?v=...` and `js/main.js?v=...` in `index.html` (currently `v=2.6`) so mobile/desktop browsers don't run stale JS against updated JSON schemas.
- **Security:** Always escape dynamic strings rendered into `innerHTML` with `esc()` from `js/utils.js`.

---

## 7. Hard Rules & Verification Before Pushing

1. **Zero Personal Info (PII):** This repository is **PUBLIC**. Never commit real names, personal emails, student IDs, passwords, or absolute local machine paths into any tracked file. Use GitHub's noreply email in git config.
2. **Ground Truth:** Course study content (dates, laws, treaties, slide citations) must strictly match the official course source slides/PDFs. Never hallucinate facts or slide numbers.
3. **Pre-Push Checks (Run Every Time):**
   - Run `node --input-type=module --check` on every file in `js/` and `js/ui/`.
   - Validate all JSON files in `data/` parse cleanly and every referenced `.mp3`, `.mp4`, and `.vtt` file exists.
   - Start `python -m http.server 8000` locally (never open `index.html` via `file://` for ES modules because `fetch()` requires HTTP) or verify after pushing on the live GitHub Pages URL.
4. **Git & Deploy:** Push directly to `origin main`. GitHub Pages builds automatically within ~30 seconds (`.nojekyll` is present).

---

## 8. Suggested Next Enhancements (Backlog)

- **iOS Home Screen Icon:** Add a `180x180` `assets/apple-touch-icon.png` + `<link rel="apple-touch-icon" href="assets/apple-touch-icon.png">` in `index.html` and add PNG icons to `manifest.webmanifest` so Safari on iPhone displays a crisp app icon instead of a page screenshot.
- **New Courses:** Add upcoming courses (e.g., *Genel İletişim*, *Türk Dili*) under `data/<courseId>/` + `manifest.json`.
- **Optional Study Features:** Built-in Pomodoro focus timer, per-question user bookmark/notes, or a Service Worker (`sw.js`) for full offline caching of JSON/UI assets on mobile.
- **Optional Future Sync:** Only if the user explicitly asks for cross-device sync or leaderboards, integrate a free backend like Supabase/Firebase.
