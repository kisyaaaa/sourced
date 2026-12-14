# Sourced assistant server

A Cloudflare Worker (Workers Free plan) for assistant mode (SPEC.md §16, milestone M9). The app sends
the learner's last questions; the Worker asks **Gemini 3.5 Flash-Lite on the Gemini API free tier**
and returns its answer.

**Google Search is off** (`GEMINI_SEARCH = "off"` in `wrangler.toml`): on 14 Dec 2026, Grounding with Google
Search is "Not available" on the free tier for new accounts, so the model answers from memory and the app says the
answer has no source. With `"on"`, the Worker also returns the answer's links and Google's Search Suggestions.

- The Gemini key is a Worker secret. It is never in the app, in this folder or in Git.
- No billing account on the Google project: when the free quota is used up, Google answers with an
  error (the companion says so), never with a bill.
- Google's terms for grounding: the answer, its links and the Search Suggestions are shown exactly as
  Google returns them (no score, no sorting, no cache). The app labels them "AI answer · Google Search
  · not verified".
- Nothing is stored; the log never contains the questions.

## Commands (Windows: write `npx.cmd`)

```
cd server
npm install
npx.cmd wrangler secret put GEMINI_API_KEY   # paste the key when asked
npx.cmd wrangler deploy                      # prints https://sourced-assistant.<subdomain>.workers.dev
npx.cmd wrangler tail                        # live log (errors from Gemini)
```

Check: open the Worker URL in a browser. It shows `{"ok":true,"model":"…","keySet":true}`.

Local test: put `GEMINI_API_KEY=…` in `server/.dev.vars` (ignored by Git), then `npx.cmd wrangler dev`.

The model is `GEMINI_MODEL` in `wrangler.toml`. If Google refuses it for the account, the log says so:
change the model there and deploy again.

The core (`src/reply.ts`) is pure and tested by `__tests__/assistantServer.test.ts` with a fake Gemini.
