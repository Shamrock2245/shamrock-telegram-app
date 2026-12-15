# AGENTS — Multi-Agent Coordination

Who may change what in **this** repo, and the rules that keep Telegram a clipboard.

---

## Where work belongs

| System | Role |
|--------|------|
| `Shamrock2245/shamrock-leads` | Super CRM. System of record for leads, cases, and paperwork state. Clerk-of-court case tracking is specced there (PR #368). |
| This repo | Telegram pages that collect and display, plus Netlify relays. No secrets in the browser. No packet creation. No bond decision. |
| `shamrock-bail-portal-site` | Wix clipboard. GAS sources live there, not here. |
| Scrapers (`swfl-arrest-scrapers`) | Not a dependency. They fail closed: no guessed data, and a blocked source stays off until its source contract is proven. Do not send this app's work there. |
| `shamrock-node-red` | Not called by this repo. |

Do not pin a GAS clasp deployment (`@517`, `@518`, or any other number) from this repo. The server reads `GAS_WEB_APP_URL`. The client never receives that URL.

---

## The Agents

### Antigravity (Google Gemini)

| Field | Value |
|-------|-------|
| Specialty | Architecture, security, Netlify relays, audits |
| Repos | `shamrock-telegram-app`, `shamrock-bail-portal-site`, `shamrock-leads` |

**Antigravity owns in this repo:**

- `netlify/functions/` and `netlify/edge-functions/`
- `netlify.toml`
- `.agent/`
- `AI_AGENT_NETLIFY_GUIDE.md`
- Webhook relays (ElevenLabs, Twilio, Telegram). Memory and post-call CRM calls go to shamrock-leads. Tool relays that still target GAS fail closed when their secret is unset.

DocuSeal packets are staff-issued in shamrock-leads. `/api/send-paperwork` stays retired (HTTP 409).

### Manus

| Field | Value |
|-------|-------|
| Specialty | Mini-app UI |
| Repos | `shamrock-telegram-app` (primary) |

**Manus owns:**

- Page UI: `intake/`, `payment/`, `status/`, `updates/`, `documents/`, `defendant/`, `paperwork/`
- `shared/theme.css`
- Frontend bugs (tap targets, loading states, `sessionStorage` form persistence)

Pages call `/api/miniapp`, `/api/crm-intake`, or `/api/paperwork`. They do not call GAS.

### Voice and chat (not developers)

| Surface | Where behavior lives |
|---------|----------------------|
| Inbound voice | Brendan, unless `ELEVENLABS_AGENT_ID` is set to some other non-Eric id. Greeting: `netlify/lib/brendan-assistant-greeting.js`. Routing: `twilio-voice-inbound.js`. Init: `elevenlabs-init.js` (no Brendan greeting override for Sofia / `lang=es`). The Eric agent id is retired. |
| Web chat | `netlify/functions/ai-concierge.mjs` (`SYSTEM_PROMPT`, `gpt-4o-mini`) |

See [IDENTITY.md](./IDENTITY.md). Do not put case logic or secrets into the greeting or the chat prompt.

---

## Handoff

At the end of a session:

0. Before writing company contact info, read `MEMORY.md`. The only phone defined in client code here is `SHAMROCK_PHONE` in `shared/brand.js`. Do not invent others.

1. Add or update `YYYY-MM-DD.md` in `.agent/` with what changed, what is open, and commit hashes. Those files are session history. Current behavior is `STATUS.md` and this file.

2. Update `MEMORY.md` when a new never/always rule shows up in the code.

3. Leave the repo deployable. `npm test` is `node --test tests/*.mjs` (Node 22).

---

## Conflict resolution

| Scenario | Resolution |
|----------|------------|
| Two agents edit the same file | The later note names the earlier commit. If behavior conflicts, Brendan decides. |
| Disagreement on approach | Write both in the session log. Brendan decides. |
| A bug from an earlier session | Fix it and note it. |
| Unclear ownership | This file, then Brendan. |

---

## Who touches what

| Path | Primary owner |
|------|----------------|
| `netlify/functions/` | Antigravity |
| `netlify/edge-functions/` | Antigravity |
| `netlify/lib/brendan-assistant-greeting.js` | Antigravity |
| `shared/brand.js` | Shared |
| `shared/theme.css` | Manus |
| `intake/`, `payment/`, `status/`, `updates/`, `documents/`, `defendant/`, `paperwork/` | Manus |
| `netlify.toml` | Antigravity |
| `.agent/` | Antigravity |
| `AI_AGENT_NETLIFY_GUIDE.md` | Antigravity |
| `README.md`, `STATUS.md` | Whoever changed the behavior they describe |

See [TOOLS.md](./TOOLS.md) and [MEMORY.md](./MEMORY.md).
