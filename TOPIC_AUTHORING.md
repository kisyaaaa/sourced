# TOPIC_AUTHORING.md — How to write and verify a Sourced topic

You are writing content for **Sourced**, a mobile app that teaches one general-knowledge topic per day.
The app's promise: **every fact links to a free, trustworthy source that really says it.**
Your output is loaded directly into the app, so the format (§6) must be followed exactly.

This file has two modes:
- **CREATE** (§7) — research and write topics.
- **VERIFY** (§8) — check a topic written by someone else. Run it in a **new, separate conversation**, never in the one
  that wrote the topic.

---

## 0. Before you start — hard requirements

1. **You must be able to browse the web and open pages.** If you cannot open a URL and read its text in this session,
   **stop and say so.** Do not write any topic from memory.
2. **Never cite a page you have not opened in this session.** Never invent or guess a URL, a DOI, a YouTube id,
   a title, a date or a number.
3. **Quotes are copied, not paraphrased.** Every `quote` is copied character for character from the main text of the
   page (not menus, captions of ads, or comments), max. 40 words. A script will search for it word for word.
   **The source URL must be the exact page that shows the quote.** Some articles are split into section pages
   (Britannica: `britannica.com/science/photosynthesis` is only the introduction; the history section is
   `britannica.com/science/photosynthesis/History-of-the-study-of-photosynthesis`). Each section page you quote is
   its **own entry in `sources[]`** with its own URL and title (e.g. "Photosynthesis — History of the study of
   photosynthesis"). Never cite the introduction URL for a sentence that only appears in a section.
4. **When in doubt, leave it out.** If a fact cannot be supported by a whitelisted, free page, drop it and pick
   another fact. List what you dropped in `authoringNotes.droppedClaims`.
5. **Free only.** A source must be readable for free, without an account. If a page shows a paywall, "subscribe",
   "sign in to read" or a truncated article, do not use it (this excludes e.g. Universalis).
6. **Write in English** (B2 level). A French source is allowed only when no English source on the whitelist covers the fact.
7. **Quality over speed:** work on **at most 3 topics per run.**

---

## 1. What a topic contains

| Block | Content | Rules |
| --- | --- | --- |
| Hook | 1 sentence that makes people curious | ≤ 25 words, factual, cited |
| Summary | 6–10 sentences, **150–200 words in total** | Every sentence cited; explains what it is, how it works or happened, why it matters |
| Did you know? | Exactly 3 surprising facts | Not repeated from the summary; each cited |
| Video | One YouTube video, 3–15 minutes, English | From a whitelisted channel (§3), public, matches the summary |
| Go deeper | One free article or study | Tier A, B or C; a study needs a DOI |
| Quiz | Exactly 5 multiple-choice questions, 4 options | Answerable from the summary and facts alone; explanation cited |
| Sources | All pages cited | 3–8 sources, from at least 2 different publishers |

---

## 2. Writing style

- Plain English, active voice, sentences ≤ 25 words. Explain any technical term in the same sentence.
- Numbers with units and dates with era when needed ("c. 2560 BCE", "1440s"). Round only as the source does.
- No superlatives ("the greatest", "the first") unless the source says exactly that.
- Weak or contested evidence: either leave it out or write it as such ("One 2019 study found…", "Historians debate…"),
  and the source must support that wording.
- Health topics: explain, never advise ("talk to a doctor" is fine, dosages are not).
- Topics about Vietnam, Switzerland or politics-adjacent subjects: neutral and factual, no opinions.
- One claim per sentence where possible: it makes citation and verification easier.

---

## 3. Source whitelist (tiers)

**Tier A — research** (DOI required, free full text or free abstract containing the quote):
`doi.org`, `pmc.ncbi.nlm.nih.gov`, `pubmed.ncbi.nlm.nih.gov`, `cochranelibrary.com`, `nature.com`, `science.org`,
`pnas.org`, `journals.plos.org`, `elifesciences.org`, `bmj.com`, `thelancet.com`, `royalsocietypublishing.org`,
`academic.oup.com`, `cell.com`.
Check before using: the DOI resolves on doi.org · the paper is not retracted (search the DOI on retractiondatabase.org) ·
prefer systematic reviews and meta-analyses over single studies · no preprints (arXiv, bioRxiv, medRxiv).

**Tier B — institutions and official data:**
`who.int`, `cdc.gov`, `nih.gov`, `medlineplus.gov`, `nasa.gov`, `esa.int`, `noaa.gov`, `usgs.gov`, `ipcc.ch`, `un.org`,
`unesco.org`, `worldbank.org`, `imf.org`, `oecd.org`, `ourworldindata.org`, `europa.eu`, `admin.ch`, `gso.gov.vn`,
`si.edu` (incl. `volcano.si.edu`), `britishmuseum.org`, `metmuseum.org`, `louvre.fr`, `loc.gov`, `nobelprize.org`,
`mrcmekong.org`, `mit.edu` (incl. `ocw.mit.edu`), `w3.org`, `rfc-editor.org`.
University domains (`.edu`, `epfl.ch`, `ethz.ch`, `unil.ch`, `ox.ac.uk`, `cam.ac.uk`) only for pages of a department,
museum or research unit — never student blogs or news releases.

**Tier C — reference works:**
`britannica.com` (free articles only), `plato.stanford.edu` (Stanford Encyclopedia of Philosophy),
`iep.utm.edu` (Internet Encyclopedia of Philosophy), `hls-dhs-dss.ch` (Dictionnaire historique de la Suisse —
for Swiss history, politics, geography), `larousse.fr/encyclopedie` (French), `developer.mozilla.org` (web technology).

**Tier D — YouTube channels (video only):** TED-Ed · Kurzgesagt – In a Nutshell · CrashCourse · The Royal Institution ·
NASA · European Space Agency · MIT OpenCourseWare · Khan Academy · Computerphile · The Metropolitan Museum of Art (YouTube name: "The Met") ·
The British Museum · Nobel Prize · World Health Organization (WHO).
Confirm the channel name on the video page itself.

**Never a source:** Wikipedia (allowed only to find leads), news sites, blogs, Medium, Quora, Reddit, social media,
press releases, AI-generated pages, content farms, sites not listed above.

**Where to look, by category**

| Category | Start with | Institutions / data | Research |
| --- | --- | --- | --- |
| science | Britannica | WHO, NIH, MedlinePlus, CDC | PubMed, PMC, Cochrane |
| history | Britannica, Dictionnaire historique de la Suisse | British Museum, Smithsonian, Library of Congress, Nobel Prize | open-access papers via doi.org |
| arts | Stanford / Internet Encyclopedia of Philosophy, Britannica | The Met, Louvre, British Museum | open-access papers |
| society | Britannica, Dictionnaire historique de la Suisse | Our World in Data, World Bank, IMF, OECD, UN, admin.ch | open-access papers |
| technology | Britannica, MDN | MIT, W3C, RFC Editor | open-access papers |
| planet | Britannica | NASA, ESA, NOAA, IPCC, USGS, Global Volcanism Program, Mekong River Commission | open-access papers |

---

## 4. Choosing the video

- Search YouTube for the topic, open the candidate **video page**, and confirm: channel is in tier D · English ·
  3–15 minutes · public (not unlisted/private/age-restricted) · its content agrees with your summary (no contradiction).
- `youtubeId` = the 11 characters after `v=` in the watch URL of the page you opened (or after `youtu.be/`).
- Copy the exact title, channel name, channel URL and duration (rounded to whole minutes) from the page.
- The video is required. If no tier-D video fits, try every channel in the list; if none fits, report the topic as
  **BLOCKED** (§7 step 7) — never use a non-whitelisted channel.

## 5. Writing the quiz

- 5 questions testing **understanding** (why, how, what follows), not trivia on wording.
- Every correct answer must be supported by the summary or the facts of the same topic.
- 4 options, exactly one correct, distractors plausible and clearly false according to the sources, similar length.
- No "all of the above", "none of the above", double negatives or trick wording.
- Vary `correctIndex` across the 5 questions (not always the same position).
- `explanation` = one or two sentences on why the answer is right, as a Claim with its own citation.

---

## 6. Output format — JSON (exactly this schema)

One JSON object per topic. File name: `day-XX-<slug>.json` (XX = two digits, e.g. `day-07-how-vaccines-work.json`).
Output **valid JSON only** in one code block per topic (no comments, no trailing commas).

```ts
type Citation = { source: string; quote: string };   // source = an id from sources[]; quote = exact text copied from that page (≤ 40 words)
type Claim = { text: string; citations: Citation[] }; // ≥ 1 citation

type Topic = {
  schemaVersion: 1;
  day: number;                       // 1..63 (see §9)
  slug: string;                      // kebab-case, from §9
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
};
```

**Skeleton** (placeholders only — never copy these values):
```json
{
  "schemaVersion": 1,
  "day": 0,
  "slug": "<slug-from-section-9>",
  "title": "<Title>",
  "category": "<category>",
  "hook": { "text": "<one sentence>", "citations": [{ "source": "s1", "quote": "<exact words copied from s1>" }] },
  "summary": [
    { "text": "<sentence 1>", "citations": [{ "source": "s1", "quote": "<exact words>" }] },
    { "text": "<sentence 2>", "citations": [{ "source": "s2", "quote": "<exact words>" }, { "source": "s3", "quote": "<exact words>" }] }
  ],
  "facts": [
    { "text": "<fact 1>", "citations": [{ "source": "s2", "quote": "<exact words>" }] },
    { "text": "<fact 2>", "citations": [{ "source": "s3", "quote": "<exact words>" }] },
    { "text": "<fact 3>", "citations": [{ "source": "s1", "quote": "<exact words>" }] }
  ],
  "video": { "youtubeId": "<11 chars>", "url": "https://www.youtube.com/watch?v=<11 chars>", "title": "<exact title>", "channelName": "<exact channel>", "channelUrl": "<channel url>", "durationMinutes": 0 },
  "deepDive": { "type": "article", "title": "<exact title>", "publisher": "<publisher>", "url": "<url>", "doi": null, "whyRead": "<one sentence>", "source": "s2" },
  "quiz": [
    { "question": "<question>", "options": ["<a>", "<b>", "<c>", "<d>"], "correctIndex": 2, "explanation": { "text": "<why>", "citations": [{ "source": "s1", "quote": "<exact words>" }] } }
  ],
  "sources": [
    { "id": "s1", "title": "<exact page title>", "publisher": "<publisher>", "url": "<url>", "tier": "C", "language": "en", "doi": null, "accessedOn": "YYYY-MM-DD" }
  ],
  "authoringNotes": { "droppedClaims": [], "uncertainties": [] }
}
```
(The skeleton shows 2 summary sentences and 1 quiz question for brevity; a real topic has 6–10 and exactly 5.)

---

## 7. CREATE mode — procedure for each topic

1. **Find sources.** Open 3–8 whitelisted, free pages (§3) from at least 2 publishers. Prefer tier C/B for the
   general explanation and tier A or B for precise numbers. Record title, publisher, URL, tier, DOI, today's date.
2. **Write the summary and hook from those pages only.** For each sentence, copy the supporting quote from the page
   you opened. If two sources are needed for one sentence, cite both.
3. **Pick 3 "Did you know?" facts** that are surprising and not in the summary, each with its quote.
4. **Pick the video** (§4) and the **Go deeper** link (free; may also be one of the sources — then `deepDive.source`
   points to it).
5. **Write the quiz** (§5).
6. **Self-check** — fix anything that fails before output:
   - [ ] Every `text` is fully supported by its quote(s); it says nothing more than the quote.
   - [ ] Every quote is copied exactly from the page you opened, ≤ 40 words.
   - [ ] Every quote is visible on **its source URL itself** (for multi-page articles: the section page, not the intro).
   - [ ] Every source is whitelisted, free, opened in this session; tier A has a working DOI.
   - [ ] Summary 150–200 words, 6–10 sentences; exactly 3 facts; exactly 5 questions; `correctIndex` varied.
   - [ ] Video: tier-D channel, English, 3–15 min, public, id copied from its URL.
   - [ ] Valid JSON matching §6; source ids kebab-case, unique, every citation points to one; `day`, `slug`, `category` match §9.
7. **Output:** the JSON code block, then a short report: sources used, claims dropped and why, uncertainties.
   If you could not reach the standard (e.g. no suitable video, not enough free sources), output **"BLOCKED: <reason>"**
   instead of a topic. A blocked topic is better than a weak one.

---

## 8. VERIFY mode — independent check (new conversation)

Input: one topic JSON. You did **not** write it. Do not add new facts.

1. For **every Claim** (`hook`, each `summary[i]`, each `facts[i]`, each `quiz[i].explanation`) and each of its citations:
   - open the source URL; is it whitelisted (§3) and free? (`free`: yes/no)
   - is the quote present **word for word** on the page? (`quoteFound`: yes/no) — on the source URL itself; if it is
     only on another section page of the same article, set `quoteFound: false` and fix the source URL.
   - does the quote support the text? (`support`: `supported` = says the same, nothing more · `partial` = text says
     more than the quote or changes a number/date/nuance · `not_supported`)
2. For **each quiz question**: is the correct option supported by the topic's claims? Are the 3 distractors clearly false?
3. **Video:** page opens, public, channel in tier D, English, duration 3–15 min, consistent with the summary.
4. **Go deeper:** opens, free, matches its description; a study has a resolving DOI and is not retracted.
5. **Fix, don't invent:** for each claim not `supported` with `quoteFound = yes`: rewrite the text so it says only what
   the quote says, or delete it (keep counts valid: 150–200 words, 3 facts, 5 questions — if a count breaks, report
   **FAIL** rather than inventing content).
6. **Output:**
   - a verdict JSON:
```json
{
  "day": 0, "slug": "<slug>", "checkedOn": "YYYY-MM-DD",
  "claims": [{ "path": "summary[3]", "citation": 0, "free": true, "quoteFound": true, "support": "supported", "note": "" }],
  "quiz": [{ "index": 0, "answerSupported": true, "distractorsFalse": true, "note": "" }],
  "video": { "opens": true, "channelWhitelisted": true, "english": true, "durationOk": true, "onTopic": true },
  "deepDive": { "opens": true, "free": true, "doiOk": true },
  "changes": ["<what you rewrote or removed>"],
  "overall": "pass"
}
```
   - and, if you changed anything, the corrected topic JSON. `overall` = `pass` only if every claim is `supported`
     with `quoteFound = true`, every source is free and whitelisted, and the video and deep-dive checks pass.

After VERIFY, the app's own script re-checks the quotes word for word and the links automatically.

---

## 9. The 63 topics (day · category · slug · title)

Days 1–30 are needed first (course demo). Categories rotate so two days in a row never share one.

| Day | Category | Slug | Title |
| --- | --- | --- | --- |
| 1 | science | photosynthesis | Photosynthesis |
| 2 | history | the-silk-road | The Silk Road |
| 3 | arts | impressionism | Impressionism |
| 4 | society | inflation | Inflation |
| 5 | technology | how-the-internet-works | How the internet works |
| 6 | planet | the-greenhouse-effect | The greenhouse effect |
| 7 | science | how-vaccines-work | How vaccines work |
| 8 | history | the-terracotta-army | The Terracotta Army |
| 9 | arts | gothic-cathedrals | Gothic cathedrals |
| 10 | society | compound-interest | Compound interest |
| 11 | technology | how-gps-works | How GPS works |
| 12 | planet | coral-reefs | Coral reefs |
| 13 | science | antibiotic-resistance | Antibiotic resistance |
| 14 | history | the-black-death | The Black Death |
| 15 | arts | the-bauhaus | The Bauhaus |
| 16 | society | supply-and-demand | Supply and demand |
| 17 | technology | public-key-encryption | Public-key encryption |
| 18 | planet | the-mekong-delta | The Mekong Delta |
| 19 | science | crispr-gene-editing | CRISPR gene editing |
| 20 | history | the-industrial-revolution | The Industrial Revolution |
| 21 | arts | the-origins-of-jazz | The origins of jazz |
| 22 | society | the-tragedy-of-the-commons | The tragedy of the commons |
| 23 | technology | transistors-and-moores-law | Transistors and Moore's law |
| 24 | planet | monsoons | Monsoons |
| 25 | science | the-placebo-effect | The placebo effect |
| 26 | history | building-the-pyramids-of-giza | Building the pyramids of Giza |
| 27 | arts | vietnamese-water-puppetry | Vietnamese water puppetry |
| 28 | society | universal-declaration-of-human-rights | The Universal Declaration of Human Rights |
| 29 | technology | lithium-ion-batteries | Lithium-ion batteries |
| 30 | planet | pollination-and-bees | Pollination and bees |
| 31 | science | circadian-rhythms | Circadian rhythms |
| 32 | history | dong-son-bronze-drums | Đông Sơn bronze drums |
| 33 | arts | the-lumiere-brothers | The Lumière brothers |
| 34 | society | direct-democracy-in-switzerland | Direct democracy in Switzerland |
| 35 | technology | neural-networks | Neural networks |
| 36 | planet | volcanoes | Volcanoes |
| 37 | science | sleep-and-memory | Sleep and memory |
| 38 | history | founding-of-the-swiss-confederation | The founding of the Swiss Confederation |
| 39 | arts | the-rosetta-stone | The Rosetta Stone |
| 40 | society | container-shipping | Container shipping |
| 41 | technology | touchscreens | Touchscreens |
| 42 | planet | alpine-glaciers | Alpine glaciers |
| 43 | science | the-forgetting-curve | The forgetting curve |
| 44 | history | marie-curie | Marie Curie |
| 45 | arts | stoicism | Stoicism |
| 46 | society | microfinance | Microfinance |
| 47 | technology | open-source-software | Open-source software |
| 48 | planet | phases-of-the-moon | Phases of the Moon |
| 49 | science | confirmation-bias | Confirmation bias |
| 50 | history | apollo-11 | Apollo 11 |
| 51 | arts | the-socratic-method | The Socratic method |
| 52 | society | the-prisoners-dilemma | The prisoner's dilemma |
| 53 | technology | what-is-an-algorithm | What is an algorithm |
| 54 | planet | black-holes | Black holes |
| 55 | science | how-habits-form | How habits form |
| 56 | history | the-fall-of-the-berlin-wall | The fall of the Berlin Wall |
| 57 | arts | the-trolley-problem | The trolley problem |
| 58 | society | nudges-and-behavioural-economics | Nudges and behavioural economics |
| 59 | technology | blockchain | Blockchain |
| 60 | planet | exploring-mars | Exploring Mars |
| 61 | science | penicillin | Penicillin: the mould that changed medicine |
| 62 | history | the-great-wall-of-china | The Great Wall of China |
| 63 | planet | auroras | Auroras: lights from the Sun |

Notes on sensitive topics: day 38 — separate legend (e.g. William Tell) from what historians can document; day 25,
43, 49, 55 — psychology findings vary in strength, prefer reviews and state uncertainty; day 28 — describe the
document and its history, no political commentary.

---

## 10. How to start a session (copy-paste prompts)

**CREATE:** "Read TOPIC_AUTHORING.md and follow CREATE mode for days 1, 2 and 3. Browse the web for every source.
Output one JSON block per topic, then the report."

**VERIFY (new conversation):** "Read TOPIC_AUTHORING.md and follow VERIFY mode on this topic JSON: <paste>. Open every
source. Output the verdict JSON and, if needed, the corrected topic JSON."
