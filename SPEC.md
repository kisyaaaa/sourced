# SPEC.md — Sourced (mobile app, HCMUT course project)

This file is the complete development specification for **Sourced**: the course requirements, the product, the
screens, the business rules (calendar, XP, levels, streak, quiz), the content format, the data layer (Firestore +
local cache), the content verification pipeline, the tests and the milestones.

Topic content is written and verified following `TOPIC_AUTHORING.md` (same folder). This file and
`TOPIC_AUTHORING.md` share **one JSON schema (§7)** — if you change it, change both.

Written November 2026. Library facts were checked against the Expo docs of that date; when an installed
version behaves differently, the installed version's docs win.

## 1. Course context (MUST respect — this is what we are graded on)

Course: **Mobile Application Development**, Ho Chi Minh City University of Technology (HCMUT), Department of
Computer Science and Engineering, Dr. Phan Tran Minh Khue. The project must visibly apply Chapters 1 and 2.

### Chapter 1 — Introduction to mobile application development
- **Mobile app** categories: communication/social, finance, entertainment/education, utilities. *Sourced = Education.*
- **Why mobile:** personal, always-on device with hardware and OS services. *Sourced uses: local notifications,
  offline storage, haptics, embedded video, text-to-speech (fill-in), share sheet (fill-in).*
- **Mobile app vs web app vs website:** installed apps work offline, notify, integrate with the OS.
  *Sourced's daily habit relies on a local reminder and an offline cache — the argument for a native app.*
- **Characteristics that must be visible:** short-duration focused use (one 5-minute session a day) ·
  responsiveness (immediate feedback, skeletons) · data interaction on unstable networks (small text docs, cache) ·
  battery (no background work except one scheduled notification).
- **Native vs cross-platform:** Android/iOS native vs Flutter / **React Native (JS/TS)** / Kotlin Multiplatform.
  *We use React Native (Expo) + TypeScript.*
- **Three-layer architecture:** presentation · business logic · data. **The folders MUST show it (§8).**
- **MVP:** Idea → Prototype → MVP → User feedback → Improvement → Production release.

### Chapter 2 — Mobile application design process
- **3 quality pillars:** user experience · security & privacy · business goals.
- **Product lifecycle**, **idea initiation** (problem, users, category, USP), **USP Venn diagram** (winning zone),
  **research** (surveys, interviews, competitors, **SWOT**), **Impact/Effort matrix**, **user stories** with
  acceptance criteria, **user flow**, **wireframe → mockup → prototype**, **persona**.
- **Information architecture:** bottom navigation 3–5 items; modal sheets for temporary sub-tasks.
- **Design system:** tokens (colors, type scale, **8 pt grid**), components, Material/HIG alignment.
- **Accessibility:** targets ≥ 48×48 dp / 44×44 pt; contrast ≥ 4.5:1; dynamic text; screen-reader labels.
- **Micro-interactions:** Trigger → Rules → Feedback (visual + haptic) → Loops & modes, < ~400 ms.
- **Usability testing** and **Nielsen heuristics** (system status, consistency, error prevention, recovery).
- **Handoff:** all component states (default, pressed, disabled, loading, error, empty), edge cases, offline behaviour.

### Checklist: where each course concept shows in Sourced (keep it green)

| Course concept | Where it shows in Sourced |
| --- | --- |
| Cross-platform | Expo / React Native + TypeScript, Android + iOS, runs in Expo Go |
| Mobile vs web | Local daily notification, offline cache, haptics |
| Three-layer architecture | `src/ui` · `src/domain` · `src/data` (§8) |
| Device capabilities | Notifications, haptics on quiz, embedded YouTube player, text-to-speech (fill-in) |
| Responsiveness | Cached topic opens instantly; skeletons; instant quiz feedback |
| Network constraints | Topics are small text documents; last 11 cached; video only on demand; offline banner |
| Battery | No polling, no sensors, no background tasks; one OS-scheduled notification |
| Security & privacy | No account for reading; Firestore rules block unpublished topics; progress stays on the phone; reports anonymous |
| MVP + prioritization | Quick Wins only in v1 (§3) |
| User stories | §4 with acceptance criteria |
| IA: bottom nav + sheets | Today · Archive · Progress · Settings; sources sheet, quiz exit confirm, level-up as modals |
| Design tokens + 8 pt grid | `src/ui/theme.ts` (§11) |
| Material / HIG | Ripple on Android, opacity on iOS, platform haptics, safe areas |
| Accessibility | 48 dp targets, 4.5:1, labels, font scaling, citations reachable by screen reader |
| Micro-interaction | Quiz answer feedback (§11.4) |
| All component states | default / pressed / disabled / loading / error / empty everywhere |
| Error prevention | Confirm before leaving a quiz half-way; "Report an error" on every topic |
| Offline behaviour | Cached topics readable, progress saved locally, never lost |

---

## 2. Product

**Pitch:** *One topic a day, explained in 5 minutes, with every fact linked to a source you can trust.*

- **Problem:** people want general knowledge in small daily doses but cannot tell true facts from false ones in
  their feeds; learning apps rarely show where their facts come from.
- **Persona — Ana, 23, "The Curious One":** young professional in Ho Chi Minh City; reads in short breaks; wants to
  learn one new thing a day and trust it; misses days and wants to catch up.
  **Design test question:** *Can Ana learn today's topic in 5 minutes — and check where any fact comes from in one tap?*
- **USP:** the daily culture app where every fact links to a free, whitelisted source.
- **Content:** topics in 6 categories (Science & mind, History, Arts & ideas, Society & economy, Technology,
  Planet & space), one per day. **Season 1 = the 13 complete topics (days 1–13, decided 2026-12-03)**; the 63-topic
  plan of `TOPIC_AUTHORING.md` §9 is the backlog (its day numbers are not the app's). English only in v1.
- **A topic** = hook · summary (150–200 words) · 3 "Did you know?" facts · 1 YouTube video · 1 "Go deeper"
  article or study · 5-question quiz · sources. Every factual sentence carries citations (§7).
- **Calendar (changed 2026-12-14, owner's decision):** each learner's season starts when the app is first opened:
  **day 1 = the first topic, on the day of the first launch**, then one new topic a day; past topics never close; future
  topics are locked until their date; after day 13 → "Season 1 complete". (Before: one shared calendar, launch day =
  day 6 on 2026-12-03.)
- **Gamification** (rewards understanding, not clicks): XP, 6 levels, daily streak (§6).

---

## 3. MVP scope (Impact/Effort)

- **Quick Wins — v1, in this order:** topic screen from local JSON · sources sheet · quiz · calendar + archive +
  locks · Firestore content + offline cache · XP, levels, streak · **Garden** progress screen (`DESIGN.md` §4) ·
  **topic images** (`DESIGN.md` §5) · daily notification · embedded video with progress · haptics · report an error ·
  content validation script.
- **Major Projects — later:** accounts and sync · Vietnamese/French content · personalised topics.
- **Fill-ins:** listen to the summary (`expo-speech`) · share topic as image · bookmarks · home-screen widget.
- **Thankless — never:** public leaderboards · AI-generated *daily topics* at runtime (daily topics stay human-checked JSON).
- **Added 2026-12-04 (professor's feedback: "what if the user is driving?"):** an **assistant mode** — a voice
  companion the user can talk to freely, with a personalised avatar (§16). It replaces "chat" in the old Thankless list.

---

## 4. User stories (acceptance criteria)

1. **As a learner**, I want one topic a day, so that learning becomes a habit.
   - Today tab opens on today's topic with date and category; cached → instant; otherwise skeleton then content < 2 s on 4G.
2. **As a new user**, I want past topics available, so that I learn from day one.
   - First launch opens day 1; each following day adds one topic to the Archive (newest first), each "Done" or "Not done".
3. **As a learner who missed a day**, I want to catch up, so that I don't lose the topic.
   - Past topics never lock and give the same XP; future topics show a lock + their date and cannot be opened.
4. **As a learner**, I want to check where a fact comes from, so that I can trust it.
   - Each cited sentence shows superscript numbers; tapping a number opens the sources sheet at that source
     (title, publisher, tier label, supporting quote, "Open source" button).
5. **As a learner**, I want a quiz, so that I know I understood.
   - 5 questions, one at a time; after answering: correct option highlighted, explanation + its source, haptic;
     final screen: score, XP gained, progress to next level.
6. **As a learner**, I want XP and levels, so that I see progress.
   - XP rules of §6 applied once per action per topic; level-up modal when a threshold is crossed.
7. **As a learner**, I want a reminder at a time I choose, so that I don't forget.
   - Asked after the first completed quiz (not on first launch); default 19:00; no reminder if today's quiz is done.
8. **As a learner offline**, I want cached topics to open, so that I can learn on the bus.
   - Today + last 10 open topics cached (text, quiz, sources); video shows "Needs a connection"; offline banner.
9. **As a learner**, I want each topic I master to grow a plant in my garden, so that my progress feels alive.
   - Passing a quiz (≥ 3/5) grows a plant (species = category, size = score); tapping it shows which topic it came from
     and opens that topic (`DESIGN.md` §4).
10. **As a learner**, I want to report an error, so that the content stays correct.
   - "Report an error" sheet: choose the sentence/question + free text (max 500 chars); works offline (queued).

---

## 5. Screens and navigation (expo-router)

**Bottom tabs (4):** **Today** · **Archive** · **Garden** · **Settings**.

**The look of every screen, the Garden and the topic images are specified in `DESIGN.md` (same folder), which
replaces §11 below.**

1. **Onboarding (first launch, 3 cards):** what Sourced is · "Every fact has a source — tap the numbers" · "Day 1 opens
   the day you start, then one new topic every day" → Start.
2. **Today:** header (date, streak icon + count, level chip); topic card (category label, title, hook,
   reading time, status). Tap → Topic.
3. **Topic (`/topic/[day]`):** title + category · hook · summary with citation numbers · "Did you know?" (3 cards,
   tap to reveal) · video player · "Go deeper" card (opens in-app browser via `expo-web-browser`) · **Start the quiz**
   button · footer: "Verified against its sources on {date}" · "Report an error".
4. **Sources sheet:** list of the topic's sources (number, title, publisher, tier label A/B/C/D, quote, Open).
5. **Quiz (`/quiz/[day]`):** progress 1/5 · question · 4 options (radio cards) · Check → feedback · Next. Leaving
   mid-quiz asks for confirmation. **Result:** score, XP breakdown, level bar, Done.
6. **Archive:** list by date (newest first) with category filter chips; locked future items hidden except the next 3
   (shown with a lock and date); done/not-done markers.
7. **Garden (progress):** XP ring + level · streak · a walkable garden where each passed quiz (≥ 3/5) grows one plant;
   tapping a plant opens a sheet that links back to its topic (`DESIGN.md` §4) · per-category progress (x/n, n = topics in that category).
8. **Settings:** daily reminder (on/off, time) · text size note (uses system) · "Your progress is stored on this phone
   only" · reset progress (confirm) · about & sources policy.

**Global:** offline banner "Offline — saved topics only". Never lose progress on reconnect.

---

## 6. Business rules (pure TypeScript in `src/domain`)

### 6.1 Calendar (`calendar.ts`)
- **Per learner (since 2026-12-14):** `start` = the date (Asia/Ho_Chi_Minh, UTC+7) of the first launch, saved on the
  phone (`season:start`, `useCases/season.ts`). `opensAt(day, start) = start 00:00 (UTC+7) + (day − 1) days`.
  A phone that already had progress keeps every day it used open (start moved back). "Reset progress" restarts at day 1 today.
- **Server schedule** (unchanged, Firestore `publishAt`): `LAUNCH_DATE` / `LAUNCH_DAY` in `src/domain/config.ts`,
  `publishAt(day) = LAUNCH_DATE 00:00 (UTC+7) + (day − LAUNCH_DAY) days`; Season 1 is fully published since 2026-12-10.
  Adding topics: append days 14, 15… and raise `SEASON_LENGTH` and `SEASON_CATEGORY_COUNTS` (a test checks them).
- `isOpen(day, now, start) = now ≥ opensAt(day, start) and now ≥ publishAt(day)`; `todayDay(now, start)` = largest
  open day ≤ `SEASON_LENGTH`.
- For demos: a hidden debug setting can shift "now" (long-press the version number in Settings; development builds and the grader's APK, `EXPO_PUBLIC_DEMO_TOOLS=1`).

### 6.2 XP (`xp.ts`) — each action pays once per topic
| Action | XP | Counted when |
| --- | --- | --- |
| Read summary | 10 | Scrolled to its end and ≥ 20 s on the topic screen |
| Open "Did you know?" | 5 | All 3 cards revealed |
| Watch video | 20 | ≥ 70 % of the duration played |
| Open "Go deeper" | 5 | Link opened |
| Quiz | 10 per correct answer | First completed attempt only |
| Perfect quiz | +15 | 5/5 on the first attempt |
| **Max per topic** | **105** | 63 topics → 6,615 XP max |

### 6.3 Levels (`levels.ts`)
Curious 0 · Learner 300 · Explorer 900 · Scholar 1,800 · Sage 3,000 · Polymath 4,500 (cumulative XP).

### 6.4 Streak (`streak.ts`)
Consecutive local calendar days with ≥ 1 quiz completed (any topic). Missing a day resets the current streak to 0;
keep `best`. Computed from the stored completion dates, never stored as a counter only.

### 6.5 Quiz scoring (`quiz.ts`)
First attempt locks the XP; retakes allowed (practice, no XP). Options shuffled per attempt; `correctIndex` mapped.
A quiz is **passed** at ≥ 3/5 (any attempt): passing grows a plant in the Garden (`garden.ts`, `DESIGN.md` §4).

---

## 7. Content format — the shared JSON schema (identical in `TOPIC_AUTHORING.md`)

One file per topic: `content/topics/day-XX-<slug>.json` (XX = 2 digits). Validate with **zod** in `content/schema.ts`.

```ts
type Citation = { source: string; quote: string };   // source = an id from sources[]; quote = exact text copied from that page (≤ 40 words)
type Claim = { text: string; citations: Citation[] }; // ≥ 1 citation

type Topic = {
  schemaVersion: 1;
  day: number;                       // 1..63
  slug: string;                      // kebab-case, e.g. "photosynthesis"
  title: string;                     // ≤ 60 characters
  category: 'science' | 'history' | 'arts' | 'society' | 'technology' | 'planet';
  hook: Claim;                       // one sentence, ≤ 25 words
  summary: Claim[];                  // 6–10 sentences, 150–200 words in total
  facts: Claim[];                    // exactly 3 "Did you know?" facts
  video: {
    youtubeId: string;               // the 11-character id from the watch URL
    url: string;                     // https://www.youtube.com/watch?v=<youtubeId>
    title: string;
    channelName: string;
    channelUrl: string;
    durationMinutes: number;         // 3..15
  };
  deepDive: {
    type: 'article' | 'study';
    title: string;
    publisher: string;
    url: string;
    doi: string | null;              // required when type = 'study'
    whyRead: string;                 // one sentence, no new facts
    source: string;                  // id of the matching entry in sources[]
  };
  quiz: {                            // exactly 5
    question: string;
    options: [string, string, string, string];
    correctIndex: 0 | 1 | 2 | 3;
    explanation: Claim;              // why the answer is right, with citation
  }[];
  sources: {
    id: string;                      // short kebab-case id, e.g. "s1" or "nasa-greenhouse"; unique in the topic
    title: string;
    publisher: string;
    url: string;
    tier: 'A' | 'B' | 'C';           // A research · B institution · C reference work (videos are tier D, in video{})
    language: 'en' | 'fr';
    doi: string | null;
    accessedOn: string;              // YYYY-MM-DD
  }[];
  authoringNotes: {                  // never shown in the app
    droppedClaims: string[];
    uncertainties: string[];
  };
  verification?: {                   // written by the validation script, not by the author
    checkedOn: string;               // YYYY-MM-DD
    status: 'pass' | 'fail';
  };
};
```

Whitelist lives in `content/whitelist.json` (domains per tier + YouTube channels) — same list as `TOPIC_AUTHORING.md` §3.

---

## 8. Architecture — three layers (must stay visible)

```
app/                          # expo-router routes — thin
  _layout.tsx                 # providers, fonts, notification handler, offline banner
  onboarding.tsx
  (tabs)/_layout.tsx · (tabs)/today.tsx · (tabs)/archive.tsx · (tabs)/progress.tsx · (tabs)/settings.tsx
  topic/[day].tsx
  quiz/[day].tsx
src/
  ui/                         # PRESENTATION
    theme.ts
    components/               # Button, Chip, TopicCard, CitedText, SourceSheet, FactCard, VideoBlock, QuizOption, ProgressBar, LevelChip, EmptyState, Skeleton, OfflineBanner, ConfirmDialog, LevelUpModal
    screens/
    hooks/                    # useTopic, useArchive, useProgress (call use cases only)
  domain/                     # BUSINESS LOGIC — pure TS, no React, no Expo, no Firebase
    types.ts                  # re-exports the Topic type from content/schema
    config.ts                 # LAUNCH_DATE, XP table, level thresholds
    calendar.ts · xp.ts · levels.ts · streak.ts · quiz.ts · garden.ts
    useCases/                 # getToday, getArchive, openTopic, recordAction, submitQuiz, getProgress, scheduleReminder, reportError
    ports.ts                  # TopicSource, ProgressStore, Notifier, ReportSink interfaces
  data/                       # DATA
    firebase.ts               # init from EXPO_PUBLIC_FIREBASE_* env vars
    topicRepository.ts        # Firestore reads + cache fallback
    cache.ts                  # AsyncStorage: cached topics (today + last 10 open)
    progressStore.ts          # AsyncStorage: actions, XP events, quiz attempts, completion dates
    notifier.ts               # expo-notifications adapter
    reportQueue.ts            # queued reports → Firestore when online
content/
  schema.ts                   # zod schema (§7) — imported by app and tools
  whitelist.json
  topics/day-01-photosynthesis.json …
tools/
  validate-topics.ts          # mechanical checks (§9)
  upload-topics.ts            # firebase-admin upload with publishAt
firestore.rules
```
**Rule:** `app/` and `src/ui` never import Firebase, AsyncStorage or expo-notifications; they call use cases;
use cases depend on `ports.ts`, implemented in `src/data` (domain testable with fakes). `src/services.ts` is the
composition root: the only file that wires use cases to `src/data`; the UI imports use cases from it (enforced by ESLint).

---

## 9. Content pipeline (how topics get into the app)

1. **Authoring (outside this repo):** another AI writes topics with `TOPIC_AUTHORING.md` → I drop the JSON files into
   `content/topics/`.
2. **Independent verification (outside this repo):** a fresh AI session runs the **VERIFY** mode of
   `TOPIC_AUTHORING.md` on each file → verdict report. Sentences not supported are removed or rewritten there.
3. **Mechanical validation (this repo):** `npx tsx tools/validate-topics.ts [day…]` — no AI, deterministic:
   - zod schema; word counts (summary 150–200); exactly 3 facts and 5 questions; every Claim has ≥ 1 citation;
     every citation `source` exists in `sources[]`; `deepDive.source` exists; days unique; file name matches day/slug.
   - every source URL's domain is in `whitelist.json` for its tier; tier A requires a DOI.
   - fetch each source URL (timeout 15 s, real browser User-Agent): HTTP 200, no login/paywall redirect
     (flag URLs containing `login`, `signin`, `subscribe`, `paywall`); extract text (HTML via `cheerio`, PDF via `pdf-parse`).
   - **quote check:** normalise both sides (lowercase, unify quotes/dashes, collapse whitespace) and require the quote
     to appear in the page text. This is the key anti-hallucination check.
   - DOI: `https://doi.org/<doi>` resolves; retraction: query Crossref (`https://api.crossref.org/works/<doi>`) and
     flag any retraction/withdrawal notice; if unclear, mark "manual check" in the report.
   - video: `https://www.youtube.com/oembed?url=<video url>&format=json` returns 200 (public + embeddable);
     `author_url`/`author_name` match a whitelisted channel.
   - Output: `content/reports/validation-YYYY-MM-DD.md` (one line per failure: file, path e.g. `summary[3]`, reason)
     and sets `verification.status`/`checkedOn` in passing files. Exit code ≠ 0 if anything fails.
   - Sites that block scripts (403): report "fetch blocked — verify in browser"; never auto-pass.
     After checking such a page in a browser (quotes present), add its URL to `content/manual-checks.json`
     (`{ "<url>": { "checkedOn": "YYYY-MM-DD", "note": "…" } }`); the validator then accepts it and notes it.
     The validator never spoofs a browser to get past bot protection.
   - Run: `npm run validate [day…] [--offline] [--no-write]`. Partial/offline runs write
     `validation-YYYY-MM-DD-days-…md` / `…-offline.md` so they never overwrite the full daily report.
     Pure checks live in `tools/lib/topicChecks.ts` (unit-tested).
4. **Upload:** `npx tsx tools/upload-topics.ts` — only files with `verification.status = 'pass'`; writes
   `topics/{day}` with all fields + `publishAt` (Timestamp from §6.1). Uses `firebase-admin` with a service-account key
   from a path in `.env` (**never committed**; add to `.gitignore`).
5. **Weekly:** re-run the validator on published topics (dead links, removed videos).

---

## 10. Data layer

### 10.1 Firestore (free Spark plan)
- `topics/{day}` → the Topic JSON + `publishAt` (Timestamp). Read-only for clients.
- `reports/{autoId}` → `{ day, path, message, createdAt, appVersion }`, create-only, anonymous auth.
- **Rules (sketch — implement and test with the emulator):**
```
rules_version = '2';
service cloud.firestore {
  match /databases/{db}/documents {
    match /topics/{day} {
      allow get: if resource.data.publishAt <= request.time;
      allow list: if resource.data.publishAt <= request.time && request.query.limit <= 70; // rules are not filters: the query must include where('publishAt','<=', now)
      allow write: if false;
    }
    match /reports/{id} {
      allow create: if request.auth != null
        && request.resource.data.keys().hasOnly(['day','path','message','createdAt','appVersion'])
        && request.resource.data.message is string && request.resource.data.message.size() <= 500;
      allow read, update, delete: if false;
    }
  }
}
```
  A query without the date filter is rejected by the `list` rule — test both cases in the emulator.
- Client queries: `where('publishAt','<=', now)` ordered by `publishAt desc`, `limit(63)`.
  The query bound is `now − 10 min` (a phone clock running fast would otherwise make the list rule reject the query).
- Commands: `npm run test:rules` (emulator, needs Java) · `npm run deploy:rules` (service-account key, no login) ·
  `npm run upload [--dry-run] [--prune]` · `npx tsx tools/firebase-info.ts` (database location, anonymous auth).
- Project: `sourced-mob-app`, Firestore native, `asia-southeast1`. Topics are no longer bundled in the app: Firestore
  (+ the offline cache) is the only topic source, so a topic the server has not published cannot be read by inspecting
  the app. Since the per-learner calendar (2026-12-14), the daily locks of published topics are set by the app.

### 10.2 Local storage (AsyncStorage, JSON)
- `cache:v2:topic:{day}` (v2 since the renumbering) for today + last 10 open topics; refresh when online and the app comes to foreground.
- `season:start` → `YYYY-MM-DD`, the learner's day 1 (date of the first launch, §6.1).
- `settings:assistant` → `{ avatar: 'luna'|'pip'|'sprout'|'mochi', voice: string|null, chosen: boolean }` (assistant mode).
- `progress:v1` → `{ actions: {[day]: {summary, facts, video, deepDive}}, quizAttempts: {[day]: [{at, answers, score}]}, completionDates: string[], xpEvents: {at, day, kind, xp}[], garden: Plant[] }` (`Plant` in `DESIGN.md` §4.2).
- Topic images are bundled in the app (`content/images/`, `DESIGN.md` §5), not stored in Firestore.
- Firebase JS SDK has no persistent offline cache in React Native → our own cache above is the offline strategy.
- Anonymous auth only when a report is sent (lazy).

---

## 11. Design system — SUPERSEDED by `DESIGN.md`

**Do not implement the tokens, fonts or components of this section.** The colours, typography, components, the Garden
and the topic images are defined in `DESIGN.md`. Only the accessibility principles of §11.3 still apply (and are repeated there).
The old text is kept below for history.

### 11.1 Tokens (starting point — I may change them)
| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `bg` | `#FAF8F3` | `#141413` | Background (paper) |
| `surface` | `#FFFFFF` | `#1E1E1C` | Cards, sheets |
| `surfaceAlt` | `#F1EEE6` | `#2A2A27` | Skeletons, inputs |
| `border` | `#E3DED2` | `#3A3A36` | Dividers |
| `text` | `#1C1B18` | `#F2EFE8` | Primary text |
| `textMuted` | `#5E5A50` | `#ABA79C` | Captions, meta |
| `primary` | `#1E4D3B` | `#8CCFB2` | Buttons, links, citation numbers (deep green = "verified") |
| `onPrimary` | `#FFFFFF` | `#0F2A20` | Text on primary |
| `correct` | `#1E7A46` | `#7FD8A6` | Right answer (+ check icon + "Correct") |
| `wrong` | `#B3261E` | `#F2B8B5` | Wrong answer (+ cross icon + "Not quite") |
| `xp` | `#B7791F` | `#F0C674` | XP and level accents |

Category colours (label + icon always, never colour alone): science `#2563EB` · history `#9A3412` · arts `#7C3AED` ·
society `#0F766E` · technology `#334155` · planet `#15803D`. **Measure every text/background pair ≥ 4.5:1 in both
themes and adjust tokens that fail** (write ratios in a comment).

- **Typography:** reading text **Source Serif 4** (`@expo-google-fonts/source-serif-4`), UI **Inter**. Scale (sp):
  30 title · 22 section · 17 summary body (line height 1.5) · 15 UI body · 13 caption · 12 labels.
- **Spacing:** 8 pt grid (4 for tight gaps). **Radius:** buttons 12, cards 16, sheets 24, chips 999.
- **Buttons:** 52 high; compact 44 + hitSlop to 48. Icons `lucide-react-native` 24 px.

### 11.2 Components (all states: default, pressed, disabled, loading, error, empty)
`Screen`, `Button`, `Chip`, `TopicCard` (open/locked/done), `CitedText` (sentence + tappable superscripts),
`SourceSheet`, `FactCard` (hidden/revealed), `VideoBlock` (loading/offline/error), `QuizOption` (default/selected/correct/wrong/disabled),
`ProgressBar`, `LevelChip`, `StreakBadge`, `EmptyState`, `Skeleton`, `OfflineBanner`, `ConfirmDialog`, `LevelUpModal`, `ReportSheet`.

### 11.3 Accessibility
- Citations: each superscript is a 48 dp hit area (hitSlop) with label "Source 2: World Health Organization".
- Quiz options: `accessibilityRole="radio"`, state selected/disabled; feedback announced.
- Font scaling on; long texts scroll; no text in images.

### 11.4 Key micro-interaction: quiz answer
Trigger: tap **Check** · Rules: compare with `correctIndex` · Feedback: option colour + icon + word, haptic
(`notificationAsync(Success)` / `(Error)`), explanation slides in < 300 ms · Loop: Next button; XP counter animates on the result screen.

---

## 12. Native features (all work in Expo Go)

- **Notifications** (`expo-notifications`, local only): handler with `shouldShowBanner/shouldShowList: true`;
  Android channel `daily`; permission asked after the first finished quiz with an explanation sheet; the next 7
  reminders as DATE triggers (`{ type: SchedulableTriggerInputTypes.DATE, date, channelId: 'daily' }`, identifiers
  `daily-topic-<i>`), today skipped when today's quiz is done; the week is rebuilt on every app open and after every quiz
  (a single DAILY trigger cannot skip one day, and "DATE tomorrow + DAILY on next open" stops reminding if the app is not
  opened). Tap → `router.push('/topic/' + todayDay)` (listener + `getLastNotificationResponse` for cold start).
- **Video:** `react-native-youtube-iframe` (uses `react-native-webview`, both available in Expo Go). Track progress with
  the player ref (`getCurrentTime`, `getDuration`) every 5 s **only while playing**; 70 % → XP event.
- **Haptics:** `expo-haptics` on quiz feedback, level-up, fact reveal (`selectionAsync`).
- **In-app browser:** `expo-web-browser` for sources and Go deeper.
- **Network:** `@react-native-community/netinfo` for the banner and cache refresh.
- **Fill-ins:** `expo-speech` (read the summary aloud), `react-native-view-shot` + `expo-sharing` (share card).

---

## 13. Milestones (each ends with "what to test on my phone")

- **M0 — Setup:** Expo (SDK 58 installed — check `package.json`), TS strict, expo-router,
  ESLint/Prettier, folders (§8), theme, fonts. *Test: app opens in Expo Go with the 4 empty tabs.*
- **M1 — Topic from local JSON:** `content/schema.ts`, 2 sample topic files (placeholder text clearly marked FAKE),
  Topic screen, CitedText, SourceSheet, FactCard, Go deeper. *Test: tap every citation number; font size XL; TalkBack.*
- **M2 — Quiz + XP + levels + streak:** domain functions with Jest tests, quiz flow, result screen, progress store,
  Progress tab, level-up modal. *Test: do a quiz twice: XP only once; force a level-up with a debug button.*
- **M3 — Calendar + archive:** calendar.ts with tests, Today and Archive tabs, locks, debug date shift.
  *Test: shift the date: day 11 → today, 1–10 open, 12+ locked.*
- **M4 — Firestore + cache + rules + validator + upload:** firebase init, repository, cache, offline banner, rules with
  emulator tests, `tools/validate-topics.ts`, `tools/upload-topics.ts`. *Test: airplane mode → cached topics open;
  validator report on the real topic files.*
- **M5 — Video, notifications, haptics, reports:** player + 70 % rule, daily reminder flow, haptics, report sheet + queue.
  *Test: set the reminder 2 min ahead; tap → today's topic; watch 70 % → XP.*
- **M6 — Polish, tests, usability:** all states, a11y pass, README (run, architecture diagram, screenshots, sources
  policy, limitations), usability test with 5 classmates (time to finish a topic, quiz completion, citation taps).
  **Usability test not run (2026-12-14):** the app runs only through Expo Go from the owner's computer (no installable
  build) and the classes ended first; a heuristic review against Nielsen's heuristics stands in for it (report §10.3).
- **M7 — Assistant logic (done 2026-12-04):** `src/domain/sourceTrust.ts` (trust score, shared with the validator) and
  `src/domain/assistant.ts` (conversation state machine), ports `AssistantApi` · `Speaker` · `Listener`, Jest tests.
  *Cleanup before hand-in (2026-12-14):* the `Listener` port (listening not built) and `scoreSource()` (the full formula of
  §16.3, never called once Google Search results could not be scored) were removed as unused code.
- **M8 — Voice on the phone:** development build (EAS; **an iPhone build needs a paid Apple Developer account** — Expo docs,
  read 2026-12-14 — and the owner has no Android phone, so listening is **not built**: see Part 2 below),
  `expo-speech` (speak) + `expo-speech-recognition` (listen),
  mode switch button, a fake `AssistantApi` that answers from the 13 verified topics. *Test: say "something fun" → it
  answers aloud; say "stop".*
  **Part 1 done 2026-12-14 (works in Expo Go):** `expo-speech` adapter (`src/data/speaker.ts`), the offline companion
  `src/domain/topicAssistant.ts` + `useCases/assistant.ts` (answers only from the open verified topics, in parts, with
  their sources), screen `app/assistant.tsx` (SCR-10): greeting, big question buttons (Something fun · Tell me more ·
  Where's it from? · Repeat), very large Stop, transcript sheet. Headphones button on Today, card in Settings.
  Speech is paced (phone test 2026-12-14: "too fast, not enough pauses"): one sentence at a time, rate 0.9, 550 ms
  pause between sentences (`SPEECH` in `src/domain/config.ts`). iOS joke voices (Bad News, Bells…) are never offered.
  **Part 2 not built (owner's decision 2026-12-14):** listening (`expo-speech-recognition`) is not in Expo Go and needs a
  development build; an iPhone build needs a paid Apple Developer account (excluded: free only) and the owner has no
  Android phone to test an Android build. The learner taps the question buttons (or types when parked) instead.
- **M9 — Assistant server (100 % free, decided 2026-12-14):** `server/` = Cloudflare Worker (Free plan) holding
  `GEMINI_API_KEY`; Gemini 2.5 Flash-Lite on the Gemini API free tier with Grounding with Google Search (the only free
  option found with web search + sources, 500 grounded requests/day on 2026-12-14). **Google's grounding terms (read
  2026-12-14) forbid modifying, sorting or analysing grounded results and require showing Google's Search Suggestions
  with them → owner's decision 2026-12-14: Google Search without sorting** (§16.3): answer, links and suggestions shown
  unchanged, labelled "AI answer · Google Search · not verified". No server-side cap: without billing, Google's free
  quota is the daily limit. Until listening exists, questions are typed in the transcript.
  **Then (same day): Google Search is not free for new accounts** — Gemini 2.5 is closed to new users ("no longer
  available to new users"), and the pricing page lists Grounding with Google Search as "Not available" on the free tier
  of every Gemini 3+ model (a test call got 429 at once). **Owner's decision 2026-12-14 (option A):** Gemini 3.5
  Flash-Lite on the free tier *without* search (`GEMINI_SEARCH = "off"` in `server/wrangler.toml`): the model answers
  from memory, the companion says "Here is an AI answer. I found no source for it." and the transcript labels it
  "AI answer · no source found · not verified". The Google Search code path stays (switch "on" if it ever becomes free).
  **Deployed and working on an iPhone, 2026-12-14** (the Worker URL is in `.env`, not in Git). **No paid model, ever:** no billing account on the Google project and no paid Cloudflare plan, so a used-up
  quota can only return an error (the companion then says so and offers the verified topics), never a bill.
  The owner created the Google AI Studio key and the Cloudflare account on 2026-12-14.
- **M10 — Avatar (done 2026-12-14, web-checked):** 4 companions (Luna, Pip, Sprout, Mochi — `src/ui/companions.ts`,
  `CompanionAvatar.tsx`) with 4 visibly different states (idle · listening · thinking · speaking, static with Reduce
  Motion); picker `app/companion.tsx` (SCR-11): companion + the phone's English voices (≤ 4) + "Phone default", sample ▶,
  shown before the first use and reachable from Settings. *Test: pick a companion and a voice, press ▶, Start.*
- **M11 — Android APK (2026-12-14, the lecturer asked for it):** EAS Build on Expo's free plan, profile `preview` in
  `eas.json` (`buildType: apk`, `EXPO_PUBLIC_DEMO_TOOLS=1` so the grader can shift the date), package
  `com.kolmakova.sourced`. `.easignore` sends `.env` (public `EXPO_PUBLIC_*` values, read at build time) and never the
  service-account key or `server/`. `android.blockedPermissions` removes three permissions Expo adds and the app never
  uses (SYSTEM_ALERT_WINDOW, READ/WRITE_EXTERNAL_STORAGE). **Tested 2026-12-14 on an Android 15 emulator** (Google APIs
  image): onboarding, topic, sources sheet, quiz, garden, archive, demo date shift, airplane mode, reminder (fired after
  moving the emulator's clock past 19:00; tap → today's topic), assistant speech and AI answer all worked; the YouTube
  player loaded but playback stayed on its loading circle there (unconfirmed); an emulator has no vibration. Not tried
  on an Android phone (the owner has none).
  *Test: install the APK, open Today, long-press the version in Settings and shift the date.*

## 14. Quality bar
- TypeScript strict, no `any` in domain/data; ESLint + Prettier.
- **Jest:** calendar (launch day, boundaries, time zones), xp (each action once, perfect bonus, retakes), levels,
  streak (gaps, same-day multiples, catch-up topics count), quiz (shuffle mapping), schema validation of every topic file.
- **Rules tests** (emulator): unpublished topic unreadable by `get`; `list` without date filter rejected; reports
  create-only with limits.
- Every async action: loading + error + retry; no silent failures.

## 15. Known limitations (README + report)
- Automated verification makes errors rare, not impossible → "Report an error" + weekly re-validation.
- Progress is local: deleting the app loses it (stated in Settings).
- YouTube videos can disappear; the topic still works without its video.
- Some source sites block scripts; those links are verified in a browser and noted in the report.

---

## 16. Assistant mode (decided 2026-12-04)

Why: the professor asked what happens when the user cannot look at the screen (driving, cooking, sport). Assistant mode
is hands-free and eyes-free. It also helps people with low vision (Chapter 2 accessibility).

### 16.1 What the user gets
- A **mode switch** (headphones icon) on Today and in Settings: *Reading mode* (the app as before) ↔ *Assistant mode*.
- A friendly spoken companion with an avatar: it greets the user ("Hey, how are you today?"), talks freely, and can
  - pick something fun to learn (first from the verified topics, else a subject it chooses);
  - research a subject the user names ("I want to know more about the clarinet");
  - say where each answer comes from, aloud ("Source: Britannica").
- Commands handled on the phone: "stop", "repeat". A large Stop button is always on screen.
- The user starts the mode before driving; nothing on screen needs reading.

### 16.2 Architecture (three layers kept)
- Domain: `assistant.ts` state machine (idle → listening → thinking → speaking → listening; error → retry; stop from
  anywhere), `sourceTrust.ts`. Pure TS, tested.
- Data: `Speaker` (expo-speech) and `AssistantApi` (HTTPS call to our server). A `Listener` (expo-speech-recognition —
  not in Expo Go, needs a development build) was designed but not built (M8 part 2).
- Server (`server/`, Cloudflare Worker, free tier): holds the API key (never in the app), calls Gemini 3.5 Flash-Lite
  (free tier, model set in `wrangler.toml`), without Google Search since 2026-12-14 (not free for new accounts; see M9),
  and returns its answer (with search "on": also its links and Google's Search Suggestions, as Google gave them).
  Nothing is stored. Only the server knows the provider: the app talks
  to the `AssistantApi` port. Routing (`routeQuestion`): buttons, short requests and questions naming an open topic →
  verified topics; any other question → the assistant server (AI answer).

### 16.3 Source trust score (0–100, keep ≥ 80)
Whitelist tier A 100 · B 90 · C 80; else government/international 70, university 65, other 40. Quote found on the
page: +15 for a site outside the whitelist; quote not found −40; page not checked −20; login/paywall −30; not https −10.
*Built today (2026-12-14):* only the tier part. The companion's sources come from verified topics and keep their tier
score (`TIER_SCORE`, all ≥ 80); the full formula was removed as unused (see M7).
Daily topics keep the stricter rule of §9 (whitelist + exact quote = 100 %). Assistant answers are always presented as
AI answers, never as verified topics.
**Google Search answers are not scored** (decided 2026-12-14): Google's terms for Grounding with Google Search forbid
modifying, filtering or analysing grounded results and require showing Google's Search Suggestions with them. They are
announced aloud ("Here is what Google Search found."), labelled "AI answer · Google Search · not verified" in the
transcript, and shown with their links and suggestions unchanged.

### 16.4 Limits
- Free only: the Gemini free tier has a daily quota (the server caps requests below it) and may change; free-tier
  content is used by Google to improve its products, so the server sends only the question — no name, no progress,
  no location — and the app says so. The app sends only the learner's last 3 questions, never the answers.
- Speech recognition quality depends on the phone and on noise (a car).
- Whether speech continues with the screen locked must be tested on a real phone.

