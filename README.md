# Sourced

**One topic a day, explained in 5 minutes, with every fact linked to a source you can trust.**

Mobile app (Android + iOS) built with Expo / React Native and TypeScript for the course *Mobile Application
Development* (HCMUT). Each day opens one general-knowledge topic: a hook, a 150–200-word summary, three fun facts, a
video, a "Go deeper" link and a five-question quiz. Every factual sentence carries numbered citations; tapping a number
shows the source and the exact supporting quote.

Season 1 has 13 topics (days 1–13). Each learner's season starts when the app is first opened: day 1 opens that day
(00:00, Ho Chi Minh City time) and one new topic opens each following day. Past topics never close.

## Install on Android (APK)

`Sourced.apk` installs on Android 7.0 or later. It is handed in with the report and can be downloaded from the
[v1.0.0 release](https://github.com/kisyaaaa/sourced/releases/tag/v1.0.0) (SHA-256 `bee50e4b…63e8`, in the release notes):
open it on the phone and allow the install when Android asks. It already holds the public Firebase web config and the
assistant address, so it needs no computer, and its demo tools are on (see below). It is built in the cloud by EAS
Build, on Expo's free plan:

```bash
npx eas-cli build --platform android --profile preview   # needs a free Expo account; prints the APK's link
```

`eas.json` holds that profile and turns the demo tools on; `.easignore` sends `.env` (public values only) but never the
service-account key or the server. There is no iPhone build (it needs a paid Apple Developer account): on an iPhone,
run the app with Expo Go as below.

The APK was tested on an Android 15 emulator (14 December 2026): every screen, the quiz, offline mode, the daily
reminder and the assistant worked; YouTube playback and haptics could not be confirmed there. It has not been tried on
a real Android phone.

## Run it

Requirements: Node 22.13 or later (Expo SDK 58 does not run on Node 20), the Expo Go app on a phone (same Wi-Fi as the
computer).

```bash
npm install
cp .env.example .env        # fill in the Firebase web config: the six values are in section 11.2 of the project report
npx expo start              # scan the QR code with Expo Go
```

The assistant's AI answers need the assistant server (`server/`, see *Assistant mode*): set `EXPO_PUBLIC_ASSISTANT_URL`
in `.env` to its address, then restart with `npx expo start -c`. Without it, the companion answers from the verified
topics only.

| Command | What it does |
| --- | --- |
| `npm test` | Jest: domain rules (calendar, XP, levels, streak, quiz, garden, reminder, reports), topic files, validator checks |
| `npm run typecheck` · `npm run lint` | TypeScript strict · ESLint (also enforces the three layers, see below) |
| `npm run test:rules` | Firestore security rules on the emulator (needs Java) |
| `npm run validate [day…]` | Checks every topic against its sources (see *Content pipeline*) |
| `npm run upload [--dry-run] [--prune]` | Publishes verified topics to Firestore (needs the service-account key, never committed) |
| `npm run images` | Rebuilds `src/ui/topicImages.ts` from `content/images/manifest.json` |
| `cd server && npx wrangler deploy` | Deploys the assistant server (Cloudflare Worker); see `server/README.md` |

Demo tools (Expo Go and the grader's APK): long-press the version number in **Settings** to shift the date by days;
**Settings → Demo tools** has the design gallery and a "+300 XP" button to show a level-up.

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
            offline cache) · progressStore ·   │  AsyncStorage, Firebase, expo-notifications,
            notifier · reportQueue · firebase  │  expo-speech, HTTPS to the assistant server
            speaker · assistantServer          │
                                              ─┘
 content/  schema.ts (zod) · topics/*.json · images/ · whitelist.json
 tools/    validate-topics · upload-topics · deploy-rules · build-image-map
 server/   assistant server: Cloudflare Worker that holds the Gemini key (never in the app)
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
(react-native-youtube-iframe) · in-app browser for sources (expo-web-browser) · text-to-speech for the assistant
(expo-speech). No background work besides the OS-scheduled reminders.

## Assistant mode

A spoken companion for when the learner cannot look at the screen (headphones button on Today). Four large buttons
(Something fun · Tell me more · Where's it from? · Repeat) and a very large Stop. The learner picks a companion (4
avatars) and one of the phone's voices; the companion speaks one sentence at a time, with pauses.

- **Verified topics first.** The buttons, and any question that names an open topic, are answered on the phone from the
  verified topics, with their sources said aloud ("Source: NASA").
- **AI answers on other subjects.** A question typed in the transcript (when parked) that names no topic goes to the
  assistant server (`server/`, Cloudflare Workers Free), which asks Gemini 3.5 Flash-Lite on the free tier. Google
  Search is **off** (not free for new accounts), so these answers come from the model's memory, **without sources**:
  the companion says "Here is an AI answer. I found no source for it." and the transcript labels them
  "AI answer · no source found · not verified".
- **Free only.** No billing account: a used-up quota returns an error, never a bill. Only the last 3 questions are sent
  (never the answers, a name or the progress); the server stores nothing.
- **Not listening.** Speech recognition is not available in Expo Go and needs a development build. An iPhone build
  needs a paid Apple Developer account (excluded: the project stays free), and no Android phone was available to test
  on, so listening was not built (`SPEC.md` M8). The learner taps the buttons, or types when parked.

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
- The assistant does not listen: voice input needs a development build (paid Apple account on iPhone; no Android phone
  was available).
- The assistant's AI answers (outside the verified topics) have no sources and can be wrong; they are always labelled
  as unverified. Google may use the questions on the free tier, so the app asks never to type personal details.
- Reminders are local notifications scheduled one week ahead; they are rebuilt each time the app opens.

## Project documents

`SPEC.md` (development brief) · `DESIGN.md` (visual design, Garden, images) · `TOPIC_AUTHORING.md` (how topics are
written and verified) · `Sourced — Concept Document.md` (the first product concept, kept for history) ·
`art-sources/` (source files of the illustrations, not bundled in the app).
