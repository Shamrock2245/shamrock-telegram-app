---
name: Netlify Best Practices
description: How this Telegram app uses Netlify. Pages collect and display. shamrock-leads is the system of record.
---

# Netlify Best Practices — Telegram App

## Architecture

- **Telegram pages and Wix** collect and display. No business decisions and no secrets in the client.
- **shamrock-leads** is the Super CRM: leads, cases, and paperwork state.
- **This repo** is Netlify relays and edge routing. GAS is a downstream copy for allowlisted actions, not the system of record.
- **DocuSeal packets** are staff-issued in shamrock-leads. `/api/send-paperwork` stays a 409.

## Edge functions (`netlify/edge-functions/`)

Use for voice init, inbound voice, office transfer, county header, and language header.

Do not put case decisions or scrapers here. `elevenlabs-init.js` reads memory from shamrock-leads and does not call GAS.

## Blobs (`@netlify/blobs`)

Used for the rate-limit store (`rate-limits`), not for intake drafts. Intake drafts are `sessionStorage` in `shared/brand.js`. Permanent lead and case state goes to shamrock-leads.

`/api/miniapp` fails closed when the rate-limit store errors. Other `checkRateLimit` callers still fail open.

## Functions (`netlify/functions/`)

Proxy OpenAI, Grok, ElevenLabs, shamrock-leads, and GAS. Keys stay in Netlify env vars.

There is no `analyze_risk.js`. Flight-risk scoring is `netlify/functions/risk-score.mjs` (`POST /api/risk-score`).

## Dev workflow

1. Node 22. `npm test` runs `node --test tests/*.mjs`.
2. Routes are `config.path` on the function or `[[redirects]]` in `netlify.toml`. Both exist. Read the file before assuming `/.netlify/functions/<name>` is the public path.
3. `netlify dev` is the local Netlify runtime when you need functions. The repo build command is `npm install`.
4. Do not add a GAS URL or API key to page JavaScript.
