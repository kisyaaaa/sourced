# Sourced — Concept Document

Nov 18, 2026 · Kolmakova Liliana

> **Original concept, kept for history.** Later decisions replace parts of it: Season 1 has 13 topics (not 63),
> each learner's season starts on the day the app is first opened (not one shared calendar), the Progress tab became
> the Garden, and assistant mode was added. `SPEC.md` and the change log of the project report are the reference.

## Pitch and problem

**One-line pitch:** *One topic a day, explained in 5 minutes, with every fact linked to a source you can trust.*

**Problem:** people want to learn and build their general knowledge, but the feeds they scroll mix facts, opinions and errors with no way to check. Learning apps exist, yet most do not show where their facts come from. Building culture takes a habit, and habits need a short daily format.

- **Category:** Education / entertainment (general knowledge). Not a game: the gamification (XP, levels, streaks) only rewards learning.
- **Format:** each day, one topic (a theme, a word, a concept): a short summary, surprising facts, a YouTube video, an article or study, and a 5-question quiz.
- **Promise:** every sentence that states a fact carries a source from a reviewed whitelist (section 6).

## Target users and persona

**Target users:** students and young professionals (18–35) who want general knowledge in small daily doses, in English, and who care whether what they learn is true.

**Persona — Ana, 23, "The Curious One"**

|  |  |
| --- | --- |
| Profile | Young professional in Ho Chi Minh City, phone in hand most of the day |
| Goals | Learn one new thing a day; hold her own in conversations; feel she uses her phone for something useful |
| Pain points | Feeds full of half-true facts; long articles she never finishes; learning apps that never say where facts come from |
| Mobile behaviour | Reads in short breaks (coffee, commute, before sleep); watches videos with headphones; misses days and wants to catch up |

**Design test question:** *Can Ana learn today's topic in 5 minutes — and check where any fact comes from in one tap?*

## Competition, USP and SWOT

The "one topic a day + quiz + streak" format already exists; none of the apps checked puts sources forward, which is where Sourced competes.

| Competitor | What it does | Where it falls short for Ana |
| --- | --- | --- |
| [Nibble](https://nibble-app.com/nibble-app-features) | 35+ topics, text, narrated videos, audio, quizzes, streaks; about $50/year | Content "curated by an expert team" but no citations shown; paid; no offline mode |
| [Curio AI: Daily Knowledge](https://apps.apple.com/us/app/-/id6739725206) | A daily topic explained in a chosen style, quizzes, streaks | No sources mentioned; explanations apparently AI-written |
| [MindBits](https://play.google.com/store/apps/details?id=com.app.mindbits), [Knowlet](https://apps.apple.com/us/app/-/id6754519612), [Munin](https://play.google.com/store/apps/details?id=com.munin.app), [BrainSpark](https://apps.apple.com/app/id6761674062), [Dailyosity](https://apps.apple.com/ca/app/dailyosity/id6762214224) | Daily facts or micro-lessons with quizzes | Same format, sources not put forward |
| YouTube, Wikipedia | Huge, free | No daily path, no check of understanding, quality varies |
| Classmates' projects (Aetheria, ArenaHub, Wave) | News/video/podcast aggregators | Information and entertainment, not learning |

**USP:** *the daily culture app where every fact links to a source you can check in one tap.*

**Venn — winning zone:** what we do well (sourced, short, mixed formats) ∩ what users want (learn daily, trust what they learn) ∩ what competitors don't show (their sources). **"Who cares" zone:** avatars, leaderboards against strangers, AI chats with historical figures.

**SWOT**

- **Strengths:** verified sources; three formats per topic; 5 minutes a day; 10 topics available on day one; free.
- **Weaknesses:** a solo author must write and verify 60 topics; English only in v1; no personalisation of topics.
- **Opportunities:** distrust of social-media facts; micro-learning habit apps are growing; a Vietnamese version later.
- **Threats:** established apps with large libraries; YouTube videos can be removed or made private.

## A day's topic

Each topic takes about 5 minutes without the video, 10 to 20 with it, and always follows the same five blocks.

| Block | Content | Rule |
| --- | --- | --- |
| Summary | 150–200 words in plain English | Each factual sentence ends with a numbered source link |
| Did you know? | 3 surprising facts (the "random" part) | One source per fact |
| Video | One YouTube video, 3–15 min, played inside the app | Only from whitelisted channels (section 6) |
| Go deeper | One article or study | Institutional page or peer-reviewed paper with DOI |
| Quiz | 5 multiple-choice questions, 4 answers each | Each answer shows a one-line explanation and its source |

**Calendar and catch-up**

- One shared calendar: topic *n* is published on a fixed date, the same for everyone.
- **Launch day = topic 11.** Topics 1–10 carry the 10 previous dates, so a new user finds 10 topics already open in the archive.
- **Past topics never close.** A missed day can be done later, with the same XP.
- Future topics stay locked until their date (no reading ahead).
- After topic 60, the app shows "Season 1 complete" and the archive stays open.

## XP, levels and streaks

Most XP comes from the quiz, so points measure understanding rather than clicks; each action pays once per topic.

| Action | XP | Counted when |
| --- | --- | --- |
| Read the summary | 10 | Scrolled to the end and at least 20 s on screen |
| Read "Did you know?" | 5 | All 3 facts opened |
| Watch the video | 20 | At least 70 % played (player progress events) |
| Open "Go deeper" | 5 | Link opened (reading can't be checked, so it pays little) |
| Quiz | 10 per correct answer | First attempt only; retakes are for practice |
| Perfect quiz | +15 | 5/5 on the first attempt |
| **Maximum per topic** | **105** |  |

**Levels** (cumulative XP): Curious 0 · Learner 300 · Explorer 900 · Scholar 1,800 · Sage 3,000 · Polymath 4,500. With 60 topics (6,300 XP maximum), a regular user reaches Sage and the most thorough reach Polymath.

**Streak:** the number of consecutive days with at least one quiz finished, today's topic or a past one. A missed day breaks the streak, but its topic stays available.

**Feedback:** level-up screen with a haptic, progress bar to the next level on the home screen, per-category progress (e.g. History 4/10).

## Source reliability policy

No source is 100 % reliable, so Sourced makes the rule explicit: only whitelisted sources, each fact checked against its source by a person before publishing.

| Tier | Accepted for | Examples |
| --- | --- | --- |
| A — primary research | Summary, facts, quiz, Go deeper | Peer-reviewed papers with a DOI, systematic reviews |
| B — institutions | Summary, facts, quiz, Go deeper | Universities, museums, national statistics offices, WHO, UN, NASA, ESA, national libraries and archives |
| C — reference works | Summary, facts, quiz | Encyclopædia Britannica (free articles), Stanford Encyclopedia of Philosophy, Internet Encyclopedia of Philosophy, Dictionnaire historique de la Suisse, Larousse encyclopédie |
| D — video channels | Video only | Institutional channels (NASA, Smithsonian, universities, museums) and educational channels that publish their sources (e.g. TED-Ed, CrashCourse, Kurzgesagt) |

**Never a final source:** Wikipedia (a starting point only), blogs, social media, AI-generated text, press releases, forums, and any source behind a paywall or a login (e.g. Universalis, even with a library account).

**Free only.** Every source must be readable by any user for free, without an account. A French source is accepted when no English equivalent exists (the app text stays in English).

**Where to look, by category**

| Category | Reference works (tier C) | Institutions and data (tier B) | Research (tier A) | Video channels (tier D) |
| --- | --- | --- | --- | --- |
| Science & mind | [Britannica](https://www.britannica.com/) | [WHO](https://www.who.int/), [MedlinePlus (US NIH)](https://medlineplus.gov/) | [PubMed](https://pubmed.ncbi.nlm.nih.gov/) (free full text only), [Cochrane](https://www.cochranelibrary.com/) plain-language summaries | TED-Ed, Kurzgesagt, The Royal Institution |
| History | [Britannica](https://www.britannica.com/), [Dictionnaire historique de la Suisse](https://hls-dhs-dss.ch/), [Larousse](https://www.larousse.fr/encyclopedie) | [British Museum](https://www.britishmuseum.org/), [Smithsonian](https://www.si.edu/), [Library of Congress](https://www.loc.gov/) | Open-access papers via [Google Scholar](https://scholar.google.com/) | Smithsonian, TED-Ed, CrashCourse |
| Arts & ideas | [Stanford Encyclopedia of Philosophy](https://plato.stanford.edu/), [Internet Encyclopedia of Philosophy](https://iep.utm.edu/), [Britannica](https://www.britannica.com/) | [The Met](https://www.metmuseum.org/), [Louvre collections](https://collections.louvre.fr/) | Open-access papers via Google Scholar | TED-Ed, museum channels |
| Society & economy | [Britannica](https://www.britannica.com/), [Dictionnaire historique de la Suisse](https://hls-dhs-dss.ch/) | [Our World in Data](https://ourworldindata.org/), [World Bank Open Data](https://data.worldbank.org/), [IMF](https://www.imf.org/), [United Nations](https://www.un.org/) | Open-access papers via Google Scholar | CrashCourse Economics, TED-Ed |
| Technology | [Britannica](https://www.britannica.com/), [MDN Web Docs](https://developer.mozilla.org/) | [MIT OpenCourseWare](https://ocw.mit.edu/), [W3C](https://www.w3.org/), [RFC Editor (internet standards)](https://www.rfc-editor.org/) | Open-access papers via Google Scholar | MIT OpenCourseWare, Computerphile |
| Planet & space | [Britannica](https://www.britannica.com/) | [NASA](https://www.nasa.gov/), [ESA](https://www.esa.int/), [NOAA](https://www.noaa.gov/), [IPCC](https://www.ipcc.ch/), [USGS](https://www.usgs.gov/), [Global Volcanism Program](https://volcano.si.edu/), [Mekong River Commission](https://www.mrcmekong.org/) | Open-access papers via Google Scholar | NASA, ESA, TED-Ed |

**How to check a study before using it**

1. It is published in a peer-reviewed journal and has a DOI that resolves on [doi.org](https://www.doi.org/).
2. The full text is free: check the journal page or find a legal open-access copy with [Unpaywall](https://unpaywall.org/).
3. It has not been retracted: search its DOI in the [Retraction Watch database](https://retractiondatabase.org/).
4. Prefer a systematic review or meta-analysis over a single study; a single study is written as "one study found".
5. The sentence in Sourced says exactly what the study says, no more.

**Automated verification before a topic is published**

1. **Written from sources only.** The AI writer receives the text of whitelisted pages and must attach to every factual sentence (summary, facts, quiz answers) a source link and the exact supporting quote (max. 40 words).
2. **Mechanical checks (script, no AI):** every factual sentence has a citation; the domain is on the whitelist; the page opens without login or paywall; the quote is found word for word in the page; the DOI resolves; the paper is not retracted; the YouTube video is public, embeddable and from a whitelisted channel.
3. **Independent AI verifier:** a separate run, which never sees the writer's reasoning, reads each sentence + quote pair and answers *supported*, *partly* or *not supported*. Same for each quiz answer.
4. **Gate — "when in doubt, cut":** a sentence that fails step 2 or 3 is removed or rewritten automatically and re-checked; a topic is published only when 100 % of its sentences pass.
5. **Human role:** no sentence-by-sentence reading. Liliana reads only the short report of what was cut or rewritten, and skims the final topic once.
6. **Weekly re-run:** the same script re-checks links and videos of published topics and flags anything broken.

**In the app:** a "Sources" tab per topic, the tier shown as a small label, a "Verified against its sources on \<date>" line, and a "Report an error" button. No automation reaches 100 %: the gate makes errors rare, and reports catch the rest.

## MVP scope and user stories

- **Quick wins (v1):** today's topic with its five blocks · archive of past topics · quiz with explanations · XP, levels, streak · daily reminder notification · today's topic available offline · sources tab · 60 topics written and verified.
- **Major projects (later):** Vietnamese and French versions · accounts and sync across devices · personalised topics.
- **Fill-ins:** listen to the summary (text-to-speech) · share a topic as an image · home-screen widget · bookmarks.
- **Thankless (never):** public leaderboards · AI-written topics · chat features.

**User stories**

1. **As a learner**, I want one topic a day, so that learning becomes a habit.
   - The home screen opens on today's topic; the date and category are visible; the topic loads in under 2 s, or instantly if already downloaded.
2. **As a new user**, I want past topics available, so that I have something to learn from day one.
   - On first launch, 10 past topics are open in the archive, newest first, each marked done or not done.
3. **As a learner who missed a day**, I want to catch up, so that I don't lose the topic.
   - Past topics stay open forever and give the same XP; future topics show a lock and their date.
4. **As a learner**, I want to check where a fact comes from, so that I can trust what I learn.
   - Each sourced sentence has a number; tapping it opens the source sheet (title, publisher, tier, link).
5. **As a learner**, I want a quiz at the end, so that I know I understood.
   - 5 questions; after each answer the correct one is shown with a one-line explanation and its source; haptic on right/wrong.
6. **As a learner**, I want XP and levels, so that I see my progress.
   - XP is awarded once per action per topic (section 5); a level-up screen appears when a threshold is passed.
7. **As a learner**, I want a daily reminder at a time I choose, so that I don't forget.
   - Off by default; asked after the first finished topic; time editable; no reminder once today's topic is done.
8. **As a learner offline**, I want today's topic to still open, so that I can learn on the bus.
   - The text, facts, quiz and sources of today's and the last 10 topics are cached; the video shows "Needs a connection".

## Course mapping

Sourced fits the course's "short-duration, focused purpose" app: one 5-minute session a day, built on phone features a website lacks (local reminders, offline cache, haptics).

| Course concept (Ch. 1–2) | Where it shows in Sourced |
| --- | --- |
| Mobile vs web | Local daily notification, offline cache, haptics, share sheet |
| Device capabilities | Notifications, haptics on quiz answers, text-to-speech (fill-in), embedded video player |
| Responsiveness | Today's topic pre-downloaded; skeletons while loading; instant quiz feedback |
| Network constraints | Topics are small text documents; the last 10 cached; video only on demand |
| Battery | No background work beyond one scheduled notification; no sensors left on |
| Three-layer architecture | ui (screens) · domain (calendar, XP, levels, streak, quiz scoring) · data (Firestore content + local cache and progress) |
| IA: bottom nav 3–5 items | Today · Archive · Progress · Settings; sources and quiz explanations as sheets |
| Micro-interaction | Quiz answer: tap → colour + haptic → explanation slides in (< 400 ms) |
| Error prevention | Confirmation before leaving a quiz half-way; "Report an error" on every topic |
| Accessibility | 48 dp targets, 4.5:1 contrast, labels, font scaling (long-form reading) |
| Offline behaviour | Banner "Offline — cached topics only"; progress saved locally and never lost |

**The three quality pillars**

- **User experience:** 5 minutes a day, always the same structure, progress visible.
- **Security and privacy:** no account in v1; progress stored on the phone; no tracking; content read-only from the server.
- **Business goals:** free with all 60 topics; later seasons or a paid "deep-dive" pack could be tested; credibility through sources is the brand.

## The 60 topics

Six categories, ten topics each, rotated so two days in a row never share a category; days 1–10 are already open at launch, day 11 is launch day.

| Day | Science & mind | History | Arts & ideas | Society & economy | Technology | Planet & space |
| --- | --- | --- | --- | --- | --- | --- |
| 1–6 | Photosynthesis | The Silk Road | Impressionism | Inflation | How the internet works | The greenhouse effect |
| 7–12 | How vaccines work | Gutenberg's printing press | Gothic cathedrals | Compound interest | How GPS works | Coral reefs |
| 13–18 | Antibiotic resistance | The Black Death | The Bauhaus | Supply and demand | Public-key encryption | The Mekong Delta |
| 19–24 | CRISPR gene editing | The Industrial Revolution | The origins of jazz | The tragedy of the commons | Transistors and Moore's law | Monsoons |
| 25–30 | The placebo effect | Building the pyramids of Giza | Vietnamese water puppetry | The Universal Declaration of Human Rights | Lithium-ion batteries | Pollination and bees |
| 31–36 | Circadian rhythms | Đông Sơn bronze drums | The Lumière brothers | Direct democracy in Switzerland | Neural networks | Volcanoes |
| 37–42 | Sleep and memory | The founding of the Swiss Confederation | The Rosetta Stone | Container shipping | Touchscreens | Alpine glaciers |
| 43–48 | The forgetting curve | Marie Curie | Stoicism | Microfinance | Open-source software | Phases of the Moon |
| 49–54 | Confirmation bias | Apollo 11 | The Socratic method | The prisoner's dilemma | What is an algorithm | Black holes |
| 55–60 | How habits form | The fall of the Berlin Wall | The trolley problem | Nudges and behavioural economics | Blockchain | Exploring Mars |

Read each row left to right: day 1 = Photosynthesis, day 2 = The Silk Road, … day 6 = The greenhouse effect, day 7 = How vaccines work, and so on. Topics with weak or contested evidence (e.g. learning styles, the Dunning–Kruger effect, Maslow's pyramid) were left out on purpose.

## Technical approach, risks and open questions

**Stack:** Expo + React Native + TypeScript, expo-router, Firebase Firestore (free plan) for the topics, progress stored on the phone. Every feature of v1 runs in Expo Go, so no development build is needed — much simpler than Kept.

- **Content:** one JSON file per topic in the repository (summary, facts, video id, deep-dive, quiz, sources), validated by a script, then uploaded to Firestore. Fixing an error later = edit the JSON and re-upload, no new app version.
- **Reading ahead blocked by the server:** Firestore rules allow reading a topic only when its publish date has passed, so a locked topic can't be read even by inspecting the app.
- **Offline:** today's and the last 10 topics cached on the phone (text and quiz only).
- **Video:** YouTube player embedded through a WebView component; play progress gives the 70 % XP rule. Non-embeddable or removed videos are caught by the validation script before upload.
- **Notifications:** one local daily notification (expo-notifications), rescheduled when the time changes; skipped once today's topic is done.
- **XP, levels, streak:** pure functions in the domain layer, unit-tested; history stored locally.

**Risks**

- **Content workload:** writing and verifying one topic carefully takes about 1 to 2 hours, so 60 topics means roughly 60 to 120 hours. Mitigation: AI writing and the automated verification pipeline (section 6), with a human read of the flag report only; the first 30 topics ready before the demo.
- A YouTube video can be removed after publishing → the validation script runs again before each release; the topic still works without its video.
- Quiz questions that test wording instead of understanding → one classmate reviews 10 quizzes.
- Progress lost when the app is deleted (no account in v1) → stated in Settings.

**Open questions**

- Final name (decided: *Sourced*).
- Content in English only for v1 (decided).
- Decided: 30 topics fully written and verified for the course demo (days 1–30); the other 30 follow.

## Sources

- [Nibble — features](https://nibble-app.com/nibble-app-features)
- [Curio AI: Daily Knowledge (App Store)](https://apps.apple.com/us/app/-/id6739725206)
- [MindBits: Daily Knowledge (Google Play)](https://play.google.com/store/apps/details?id=com.app.mindbits)
- [Knowlet: Daily Micro Learning (App Store)](https://apps.apple.com/us/app/-/id6754519612)
- [Munin: General Knowledge (Google Play)](https://play.google.com/store/apps/details?id=com.munin.app)
- [BrainSpark: Quiz & Learn (App Store)](https://apps.apple.com/app/id6761674062)
- [Dailyosity (App Store)](https://apps.apple.com/ca/app/dailyosity/id6762214224)
