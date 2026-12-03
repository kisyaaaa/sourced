# Sourced

**One topic a day, explained in 5 minutes, with every fact linked to a source you can trust.**

Mobile app (Android + iOS) built with Expo / React Native and TypeScript for the course *Mobile Application
Development* (HCMUT). Each day opens one general-knowledge topic: a hook, a 150–200-word summary, three fun facts, a
video, a "Go deeper" link and a five-question quiz. Every factual sentence carries numbered citations; tapping a number
shows the source and the exact supporting quote.

Season 1 has 13 topics (days 1–13). Day 6 opens on 3 December 2026 (00:00, Ho Chi Minh City), so days 1–5 are already
in the archive at launch and one new topic opens each day until 10 December.

## Run it

Requirements: Node 20+, the Expo Go app on a phone (same Wi-Fi as the computer).

```bash
npm install
cp .env.example .env        # fill in the Firebase web config (public values, protected by the Firestore rules)
npx expo start              # scan the QR code with Expo Go
```

| Command | What it does |
| --- | --- |
| `npm test` | Jest: domain rules (calendar, XP, levels, streak, quiz, garden, reminder, reports), topic files, validator checks |
| `npm run typecheck` · `npm run lint` | TypeScript strict · ESLint (also enforces the three layers, see below) |
| `npm run test:rules` | Firestore security rules on the emulator (needs Java) |
| `npm run validate [day…]` | Checks every topic against its sources (see *Content pipeline*) |
| `npm run upload [--dry-run] [--prune]` | Publishes verified topics to Firestore (needs the service-account key, never committed) |
| `npm run images` | Rebuilds `src/ui/topicImages.ts` from `content/images/manifest.json` |

Demo tools (development builds only): long-press the version number in **Settings** to shift the date by days;
**Settings → Developer** has the design gallery and a "+300 XP" button to show a level-up.

## Architecture — three layers

```
 app/  (expo-router routes, thin)            ─┐
 src/ui/  screens · components · hooks         │  PRESENTATION   React Native, no storage, no Firebase
          │ calls use cases only               │
          ▼                                   ─┘
 src/services.ts  ── composition root: the only file that wires use cases to src/data
          │
          ▼                                   ─┐
 src/domain/  calendar · xp · levels · streak  │  BUSINESS LOGIC  pure TypeScript, unit-tested,
              quiz · garden · useCases/        │                  no React, no Expo, no Firebase
              ports.ts (interfaces)            │
          ▲ implemented by                    ─┘
          │                                   ─┐
 src/data/  topicRepository (Firestore +       │  DATA
            offline cache) · progressStore ·   │  AsyncStorage, Firebase, expo-notifications
            notifier · reportQueue · firebase  │
                                              ─┘
 content/  schema.ts (zod) · topics/*.json · images/ · whitelist.json
 tools/    validate-topics · upload-topics · deploy-rules · build-image-map
```

ESLint rejects any import of Firebase, AsyncStorage, expo-notifications or `src/data` from `app/` or `src/ui`, and any
React/Expo/Firebase import from `src/domain`.

| Layer | Data | Where |
| --- | --- | --- |
| Topics | Firestore `topics/{day}`, readable only after their publication time | `src/data/topicRepository.ts`, `firestore.rules` |
| Offline copy | today + the last 10 open topics | `src/data/cache.ts` (AsyncStorage) |
| Progress | XP events, quiz attempts, completion dates, garden — **on the phone only** | `src/data/progressStore.ts` |
| Error reports | queued on the phone, sent anonymously when online | `src/data/reportQueue.ts` → `reports/{id}` |

## Device features

Local daily reminder (expo-notifications, no server) · offline cache and offline banner (NetInfo) · haptics on quiz
feedback, fact reveal and level-up (expo-haptics) · embedded YouTube player with a 70 % watch rule
(react-native-youtube-iframe) · in-app browser for sources (expo-web-browser). No background work besides the
OS-scheduled reminders.

## Sources policy

- Sources come from a reviewed whitelist (`content/whitelist.json`): **A** research with a DOI, **B** institutions
  (NASA, WHO, CDC, UNESCO, IMF, ECB, …), **C** reference works; videos only from listed channels. Never Wikipedia (used
  only to find leads), news sites, blogs or social media.
- Every claim cites at least one source with an **exact quote** (≤ 40 words).
- `npm run validate` fetches every source page and checks, without any AI: schema and word counts, whitelist and tier,
  HTTP 200 and no paywall, **each quote present in the page text**, DOIs resolve and are not retracted (Crossref), video
  public and from a whitelisted channel. Only topics that pass are uploaded.
- Pages that block scripts are never passed automatically: they are checked in a browser and listed in
  `content/manual-checks.json`.

## Known limitations

- Automated verification makes errors rare, not impossible → "Report an error" on every topic + re-validation.
- Progress is local: deleting the app loses it (stated in Settings). No account, no sync in v1.
- YouTube videos can disappear; the topic still works without its video.
- Some source sites block scripts; those pages are verified in a browser and noted in the validation report.
- English only in v1; light theme only.
- Reminders are local notifications scheduled one week ahead; they are rebuilt each time the app opens.

## Project documents

`SPEC.md` (development brief) · `DESIGN.md` (visual design, Garden, images) · `TOPIC_AUTHORING.md` (how topics are
written and verified) · `Sourced — Concept Document.md` (product concept, persona, SWOT, user stories).
