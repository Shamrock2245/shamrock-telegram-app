# AI Agent Netlify Guide: Telegram App

Context for agents changing **shamrock-telegram-app**. Current behavior is also in `STATUS.md` and `.agent/TOOLS.md`.

## What this project is

Netlify hosts the Telegram Mini App pages and the relays in front of them.

1. **shamrock-leads is the system of record** for leads, cases, and paperwork state. Do not treat Google Sheets as that record, and do not move case logic into the browser.
2. **Pages collect and display.** Intake goes to `/api/crm-intake`. Other mini-app actions go to `/api/miniapp`. Paperwork goes to `/api/paperwork`. None of those pages call the GAS URL.
3. **GAS is a downstream copy** for allowlisted `/api/miniapp` actions and for tool relays that still forward there. `GAS_WEB_APP_URL` is server-only. A missing URL fails closed.
4. **`netlify.toml`** holds redirects, headers, and the build (`publish = "."`, `command = "npm install"`). Do not add a separate server config file.
5. **Secrets** are Netlify env vars. Do not commit `.env`.

Clerk-of-court case tracking belongs in shamrock-leads (PR #368). This app does not scrape. Scrapers fail closed and are not a dependency.

Wix only collects and displays. It is not a place to put case logic.

## Where to put a change

### Edge (`netlify/edge-functions/`)

Voice start, call routing, county header, language header. Not long jobs and not CRM writes. `elevenlabs-init.js` already reads shamrock-leads memory and must not call GAS.

### Functions (`netlify/functions/`)

Proxies that need a key: OpenAI, Grok, leads, GAS. The risk endpoint is `risk-score.mjs` at `POST /api/risk-score`. There is no `analyze_risk.js`.

`/api/send-paperwork` must keep returning 409 `DIRECT_PAPERWORK_RETIRED`.

### Blobs

Rate limits only. Do not store the intake form in Blobs. The page uses `sessionStorage`.

## Local checks

1. Node 22 (`.nvmrc`).
2. `npm test`.
3. Public routes are whatever `config.path` or `netlify.toml` already maps (often `/api/...`). Confirm the mapping before adding another one.
4. `netlify dev` when you need the function runtime locally.

Production updates when `main` deploys. Land changes through a pull request. See `.agent/workflows/deploy_telegram.md`.
