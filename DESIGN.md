# DESIGN.md — Sourced visual design (for the UX/UI implementer)

This file **replaces §11 of `SPEC.md`** and adds two features: the **Garden** (progress) and **topic images**.
Read it before touching any screen. Answer Thierry in French; code and in-app text in English.

**Guiding rule: colourful, not complicated.** Pastel colour blocks, big friendly type, rounded shapes, black pill
buttons. No new navigation, no new data model beyond what is written here, no 3D, no physics, no gestures beyond scroll and tap.

The art direction comes from a reference board Thierry chose (pastel cards on cream, bold geometric sans headlines with an
italic accent word, organic blob and star shapes, black pill buttons, floating black bottom bar). Reproduce its *feel*, not its screens.

---

## 1. Design tokens — `src/ui/theme.ts` (single source of truth)

Light theme only in v1 (the pastel art direction is built for it). Dark theme = later fill-in.

### 1.1 Base colours
| Token | Hex | Use |
| --- | --- | --- |
| `bg` | `#FBF4E6` | App background (cream) |
| `paper` | `#FFFDF8` | White cards (summary, sheets) |
| `ink` | `#1A1A1A` | All text on light and pastel surfaces, icons |
| `inkMuted` | `#5C5852` | Secondary text — **only on `bg`, `paper`, `butter`, `lavender`, `peach`, `mint`** |
| `black` | `#111111` | Primary pill buttons, bottom bar, selected states |
| `onBlack` | `#FFFFFF` | Text/icons on black (18.9:1) |
| `line` | `#1A1A1A14` | Hairlines, card borders when needed (8 % ink) |
| `accent` | `#D63C83` | Decorative shapes, badges, streak flame — **never body text** (only bold text ≥ 24 px on cream: 3.97:1) |

### 1.2 Pastel palette (card and screen backgrounds)
| Token | Hex | Ink on it | Deep companion (for text/icons on white or cream) |
| --- | --- | --- | --- |
| `lavender` | `#CBCBF6` | 11.1:1 | `lavenderDeep` `#3F3BA8` (8.7:1 on white) |
| `butter` | `#F7D96A` | 12.5:1 | `butterDeep` `#6B4E00` (7.7:1) |
| `pink` | `#F5B8D7` | 10.5:1 | `pinkDeep` `#9C1D5A` (7.7:1) |
| `peach` | `#F8CCA4` | 11.7:1 | `peachDeep` `#7F4310` (7.7:1) |
| `mint` | `#A9DDD4` | 11.6:1 | `mintDeep` `#1A5F55` (7.5:1) |
| `sage` | `#B4C47E` | 9.2:1 | `sageDeep` `#46561A` (8.1:1) |
| `coral` | `#F28B82` | 7.3:1 | — (wrong-answer state only) |

**Contrast rules (measured, WCAG AA):** text on any pastel = `ink`. `inkMuted` is allowed only where listed above
(it fails on `pink`, `sage`, `coral`). Deep companions are for text/icons on `paper` or `bg` (all ≥ 6.8:1), not on pastels.

### 1.3 Category colours (one pastel + one deep per category — always with label + icon, never colour alone)
| Category | Pastel | Deep | Icon (lucide) | Garden plant |
| --- | --- | --- | --- | --- |
| science | `lavender` | `lavenderDeep` | `FlaskConical` | Tulip |
| history | `butter` | `butterDeep` | `Landmark` | Sunflower |
| arts | `pink` | `pinkDeep` | `Palette` | Cosmos (daisy) |
| society | `peach` | `peachDeep` | `Users` | Blossom bush |
| technology | `mint` | `mintDeep` | `Cpu` | Cactus |
| planet | `sage` | `sageDeep` | `Globe` | Fern |

### 1.4 Typography
- One family: **Plus Jakarta Sans** (`@expo-google-fonts/plus-jakarta-sans`): 400, 500, 600, 700, 800 + **500 Italic** for accent words.
- Signature headline style (from the reference): bold upright words + one *italic* phrase, e.g. "One topic a day, *just for your curiosity*".

| Style | Size / line height | Weight | Use |
| --- | --- | --- | --- |
| `display` | 40 / 44 | 800 (+ 500 italic accent) | Onboarding, Today title |
| `h1` | 30 / 36 | 800 | Screen titles, topic title |
| `h2` | 22 / 28 | 700 | Section titles |
| `h3` | 18 / 24 | 700 | Card titles |
| `body` | 17 / 26 | 400 | Summary text (reading) |
| `ui` | 15 / 22 | 500 | Buttons, lists |
| `caption` | 13 / 18 | 500 | Meta, credits |
| `stat` | 36 / 40 | 800 | Big numbers (XP, %, counts) |

Font scaling stays on; containers grow and scroll, never clip.

### 1.5 Spacing, radius, elevation
- **8 pt grid:** 4, 8, 12, 16, 20, 24, 32, 40. Screen side padding 20.
- **Radius:** cards 28, small cards/tiles 22, image frames 24, inputs 16, pills and chips 999, icon buttons = circle.
- **Elevation:** none on pastel cards (colour does the work); `paper` cards and sheets: `shadowColor #000, opacity 0.06, radius 24, offset 0/8` (Android `elevation: 3`).

---

## 2. Components (`src/ui/components/`) — all states: default, pressed, disabled, loading, error, empty

| Component | Spec |
| --- | --- |
| `PillButton` | Height 56, radius 999, padding 0/24. **Primary:** `black` bg, `onBlack` 15/600 text, optional trailing `ArrowRight` 20. **Secondary:** `paper` bg + `line` border, `ink` text. Pressed: scale 0.97 + Android ripple; disabled: 40 % opacity; loading: spinner replaces label, width kept. |
| `IconCircle` | 44 visual circle (`paper`, or `black` when active), icon 22, hitSlop to 48. Back, search, close, info. |
| `Chip` | Height 36, radius 999, padding 0/14, 13/600. Default `paper`; selected `black` + `onBlack`. Category chip = category pastel + deep-free `ink` text + icon 16. |
| `Card` | Radius 28, padding 20 (24 on large cards), bg = a pastel token or `paper`. Optional title row: `h3` + trailing `IconCircle`. |
| `StatTile` | Small card (radius 22, padding 16): label `caption`, value `stat`, optional sub-line. Used in a 2-column grid like the reference health tiles. |
| `ProgressRing` | SVG ring 120, stroke 12, track `#FFFFFF80`, progress `black`, value `stat` centred (XP to next level). |
| `DayDots` | Row of up to 7 circles (36) like the reference weekday selector: done = `black` with check, today = `accent` ring, future = `paper`. Used for the streak (last 7 days) and the quiz progress (5 dots). |
| `Shape` | Decorative SVGs: `Blob`, `Scallop` (12-point rounded star like the reference "Festival" badge), `Flower` (5-lobe). Props: `color`, `size`, `rotate`. **Max 2 per screen**, never behind body text, `accessible={false}`. |
| `BottomBar` | Floating pill: `black`, height 64, radius 999, margin 16 from sides and bottom (+ safe area). 4 icons (24, white): Today `Sun`, Archive `Library`, Garden `Sprout`, Settings `Settings2`. Active = icon inside a 44 white circle with `ink` icon. Labels hidden visually but set as `accessibilityLabel`. |
| `Sheet` | Bottom sheet, `paper`, radius 28 top, grabber 36×4. Used for sources, plant info, report, confirmations. |
| `TopicImage` | Frame radius 24, background = category pastel, image `contentFit="cover"` (expo-image), aspect 4:3; credit line `caption` under it when present. Skeleton = pastel block. Missing image = a category `Shape` on the pastel (never a broken image). |
| `QuizOption` | `paper` pill-card (radius 22, min height 56, padding 16), `ink` text. Selected: `black` + `onBlack`. After check — correct: `sage` bg + `Check` icon + "Correct" label; wrong pick: `coral` bg + `X` icon + "Not quite"; other options 50 % opacity. |

---

## 3. Screens (keep the structure from `SPEC.md` §5 — only the look changes, plus the Garden)

1. **Onboarding (3 cards).** Card 1 recalls the reference "Activities just for your taste": `display` headline "One topic a day, *just for your curiosity*", a playful collage of 3 tilted shapes (a `Scallop` in `pink`, a square card in `butter`, a circle in `lavender`) each carrying a sample topic title and a date, black "Start →" pill bottom-right. Cards 2–3 same layout, one shape each: "Every fact has a source — tap the numbers" · "5 topics are already waiting for you".
2. **Today.** Header: "Hello" + date (`h2`), `IconCircle`s for streak (flame icon + count badge in `accent`) and info. Hero card in the **category pastel** of today's topic: category chip, `TopicImage`, title `h1`, hook `ui`, reading time, black "Start →" pill. Below, a 2-column grid of `StatTile`s in pastels: Level, Streak (with `DayDots`), Topics learned (n/63), Garden (plants count, taps to Garden).
3. **Topic.** Background `bg`. Top: `TopicImage` (full width minus 20 padding), category chip, title. Summary in a `paper` `Card` (body style, citation numbers as small `black` circles 18 with white digits, hit area 48). "Fun facts" (labels "Fun fact 1", "Fun fact 2", "Fun fact 3") = 3 tiles in rotating pastels (not the topic's own colour), tap to reveal with a short flip/fade (< 300 ms) + `selectionAsync` haptic. Video in a `paper` card. "Go deeper" as a `butter` card with `ExternalLink`. Bottom: sticky black "Start the quiz" pill.
4. **Quiz.** Full-screen background = the topic's **category pastel** (like the pink reference screen). `DayDots` (5) at the top for progress; question `h2`; `QuizOption`s; black "Check" pill. Result screen: score `stat`, XP lines, and — if passed — the **new plant** animation (§4.4).
5. **Archive.** Category filter as a horizontal row of category chips; list items = small cards in the topic's category pastel with title, date, done check, thumbnail of the topic image (56, radius 16).
6. **Garden (was Progress).** See §4.
7. **Settings.** Plain `paper` cards on `bg`; no decorative shapes.

Motion: everything ≤ 400 ms, ease-out; arrival fades/slides ≤ 300 ms; respect Reduce Motion (`AccessibilityInfo.isReduceMotionEnabled`) by replacing movement with a fade.

---

## 4. The Garden — progress you can walk through

### 4.1 Rule
- **Each topic whose quiz is passed grows one plant.** Pass = **≥ 3/5** on any attempt. (XP rules stay as in `SPEC.md` §6: XP only on the first attempt.)
- Plant **species** = topic category (§1.3). Plant **stage** = best passing score: 3/5 → *bud*, 4/5 → *bloom*, 5/5 → *bloom + golden halo*. A later better score upgrades the stage (never downgrades).
- A failed quiz (< 3/5) shows "Your seed needs another try" + "Try again" (no plant, no penalty).

### 4.2 Data (local, in `progress:v1`)
```ts
type Plant = { day: number; species: 'tulip' | 'sunflower' | 'cosmos' | 'blossom' | 'cactus' | 'fern'; stage: 'bud' | 'bloom' | 'halo'; plantedAt: string; bestScore: 3 | 4 | 5 };
garden: Plant[]   // ordered by plantedAt; derived and updated by the domain use case submitQuiz
```
Pure domain functions in `src/domain/garden.ts`: `speciesFor(category)`, `stageFor(score)`, `plantFromQuiz(state, day, score, now)`, `slotPosition(index, day)` — all unit-tested.

### 4.3 Layout and interaction (simple on purpose)
- Top of the Garden tab: a `lavender` `Card` with `ProgressRing` (XP to next level), level name `h2`, total XP `stat`, streak `DayDots` — like the reference "Your progress" card.
- Below: the **garden canvas** — a horizontal `ScrollView` ("walk" left and right), height 320:
  - Sky = `bg`; backdrop (static, `assets/garden/src/*.svg` rendered @2x to WebP): a **waterfall** fixed on the left
    (`falls`, 200 wide) falling into a **river** that runs behind the plants (y 192–216), then a river-and-meadow band
    (`river-tile`, 320 wide) repeated to the canvas width — never stretched. Plants start right of the waterfall
    (x + 200) and stand on the meadow below the river.
  - Plants are placed on **3 rows × N columns**: `col = floor(i / 3)`, `row = i % 3`; x = `24 + col × 96 + jitter(day, ±12)`; y = row baseline (back row higher and scaled 0.85, front row 1.0); jitter is seeded by the day so positions never move between launches. Canvas width = `200 + max(screenWidth − 200, 48 + columns × 96)` (200 = waterfall).
  - Plants are **SVG components** (`react-native-svg`), one per species, ~72 px tall, props `stage` and `color` (category pastel petals + deep stroke 2 px, `sage`/`sageDeep` stems). Flat, rounded, same style as the `Shape`s. Halo = a thin `butter` ring with 4 small dots.
- **Tap a plant →** `Sheet`: the plant drawn large, "{Species}" `h2`, "Grown on {date} from the quiz on **{topic title}**", score "5/5", category chip, black pill **"Open the topic"** → `router.push('/topic/' + day)`, secondary "Close".
- Below the canvas: per-category counters as category chips ("Science 3/11" …, x/n with n = topics in that category).
- **Empty state:** ground only, a small wooden sign drawn in SVG + text "Pass your first quiz to plant your first flower" + black pill "Go to today's topic".
- **Accessibility:** each plant is a `Pressable` with `accessibilityRole="button"` and label "Tulip, from the quiz on Auroras, 5 out of 5. Opens the plant details."; a "View as list" link under the canvas shows the same plants as a simple list (screen-reader friendly).

### 4.4 Micro-interaction: a new plant grows
Trigger: quiz passed (first pass or better stage) · Rules: `plantFromQuiz` updates the garden · Feedback: on the result screen the plant
grows from the ground (scale Y 0 → 1 with `react-native-reanimated` `withSpring`, ≤ 600 ms) + `notificationAsync(Success)` haptic +
text "A new tulip is growing in your garden" · Loop: black pill "See my garden" opens the Garden tab scrolled to that plant, which
pulses its halo twice (no more than 2 pulses, never faster than 3 per second).

---

## 5. Topic images — one original image per topic

Images are **not** part of the topic JSON (the authoring format stays unchanged). They live beside it:

```
content/images/day-61-auroras.webp
content/images/manifest.json
```
```ts
// content/images/manifest.json — one entry per day
type TopicImageEntry = {
  file: string;                          // "day-61-auroras.webp"
  kind: 'illustration' | 'photo' | 'diagram';
  alt: string;                           // what it shows, starts with "Illustration:" for illustrations
  credit: string | null;                 // required for photo and diagram ("NASA", "PubChem / NIH")
  license: string;                       // "Original illustration for Sourced", "Public domain (NASA)", "CC BY 4.0"…
  sourceUrl: string | null;              // required for photo and diagram
};
```
- **Files:** WebP, 1200×900 (4:3), ≤ 150 KB each, bundled in the app (works offline). A script `tools/build-image-map.ts` generates
  `src/ui/topicImages.ts` with the static `require()` map React Native needs (rerun when images change).
- **Two kinds, two rules:**
  - **`illustration`** (default): an original image made for Sourced in the art direction below. It is **decorative**: no text,
    no labels, no numbers, no scientific structure that could be wrong (no molecule drawn by an AI, no maps). Alt starts with "Illustration:".
  - **`photo` / `diagram`**: only from a whitelisted institution with an open licence (e.g. NASA images, NOAA, PubChem structure
    images), with `credit`, `license` and `sourceUrl` filled. Use this kind when accuracy matters (a molecule, a real place, a real object).
- Shown in `TopicImage` on Today, Topic and Archive (thumbnail).

### 5.1 Illustration style prompt (paste before each subject in the image tool)
> Flat vector illustration for a mobile learning app. Pastel palette only: butter yellow #F7D96A, lavender #CBCBF6, pink #F5B8D7,
> peach #F8CCA4, mint #A9DDD4, sage green #B4C47E, on a cream background #FBF4E6, with near-black #1A1A1A outlines used sparingly.
> Bold, simple, rounded organic shapes, playful and friendly, soft paper grain, centred subject with generous margins, 4:3 landscape.
> No text, no letters, no numbers, no labels, no logos, no realistic faces, no photographic detail, no gradients heavier than two tones.

### 5.2 First three topics
| Day | Topic | Recommended image |
| --- | --- | --- |
| 61 | Auroras | **photo**: an aurora photographed by astronauts from the International Space Station (NASA imagery is generally public domain — copy the credit line from the image page). Illustration alternative: *"a night landscape with rounded snowy hills under wavy green and pink ribbons of light, a few stars"*. |
| 62 | Penicillin | **illustration**: *"a round petri dish seen from above, with a soft green mould spot on one side and a clear halo around it where small round bacteria colonies stop growing"*. If a molecule is wanted: **diagram** = the 2D structure image from PubChem's penicillin page, credited "PubChem / NIH". |
| 63 | The Great Wall of China | **photo**: the NASA ISS photograph by Expedition 10 Commander Leroy Chiao (already a source of the topic, NASA image article "Great Wall"). Illustration alternative: *"a winding wall with small watchtowers following the crest of rounded green hills, soft mountains behind"*. |

---

## 6. Implementation order (fits inside the milestones of `SPEC.md` §13)
1. **M1:** `theme.ts` tokens §1 + fonts + `PillButton`, `IconCircle`, `Chip`, `Card`, `BottomBar`, `Shape`; restyle the topic screen.
2. **M2:** `QuizOption`, `DayDots`, result screen; `garden.ts` domain + tests; Garden tab with canvas, plants, sheet, empty state, list view; grow animation.
3. **M3:** Today hero card + `StatTile` grid; Archive cards.
4. **M4:** image manifest + `build-image-map` script + `TopicImage`; images for the topics that exist.

**Done means:** every text/background pair is in the tables above; no hard-coded colour outside `theme.ts`; every component shows all its states in a dev-only "Design gallery" screen (`/dev/gallery`, hidden in production).
