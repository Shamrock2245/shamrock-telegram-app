# Shamrock Bail Bonds — Telegram Mini Apps

Mobile-first Telegram Mini Apps for Shamrock Bail Bonds, hosted on Netlify.

**Live URL:** [shamrock-telegram.netlify.app](https://shamrock-telegram.netlify.app)  
**Bot:** [@ShamrockBail_bot](https://t.me/ShamrockBail_bot)  
**Last verified against this repo:** 2026-12-15

---

## What this repo is

Eight Telegram Mini App pages, 22 Netlify functions, and 7 edge functions. The pages **collect and display** data. They do not decide cases, create signing packets, or hold secrets.

`Shamrock2245/shamrock-leads` is the Super CRM and the system of record for leads, cases, and paperwork state. Clerk-of-court case tracking is specced there (PR #368), not in this repo.

This repo's functions are server-side relays. Pages call those routes. They never call the Google Apps Script URL, and they never see `GAS_API_KEY` or the CRM key.

---

## Mini Apps

| App | Path | What it actually does |
|-----|------|------------------------|
| Hub | `/` | Navigation |
| Intake | `/intake/` | 5-step form. Posts to `/api/crm-intake` (shamrock-leads `/api/intake/submit`). If that fails, the page saves once through `/api/miniapp`. |
| Defendant | `/defendant/` | Check-in, contact update, and status lookup through `/api/miniapp` |
| Paperwork | `/paperwork/` | PIN, ID, remaining fields, then embed a DocuSeal link **staff already issued**. Calls `/api/paperwork`. Never creates a packet. |
| Documents | `/documents/` | Packet layout only. Live lookup is refused: `/api/miniapp` returns `document_lookup_unavailable` and does not call GAS. The page does not create a signing link. |
| Payment | `/payment/` | Opens the SwipeSimple link and logs payment or check-in through `/api/miniapp` |
| Status | `/status/` | Case lookup by the caller's Telegram-verified phone (`telegram_status_lookup`). Case-number lookup is refused. |
| Updates | `/updates/` | Contact updates and anonymous tips through `/api/miniapp` |

Direct links: `/`, `/intake/`, `/defendant/`, `/documents/`, `/paperwork/`, `/payment/`, `/status/`, `/updates/` on the live host above.

---

## How data moves

```
Telegram page (no secrets, no case decisions)
    │
    ├─ intake ──► /api/crm-intake ──► shamrock-leads /api/intake/submit
    │                 └─ on CRM failure, once: /api/miniapp ──► GAS
    ├─ paperwork ──► /api/paperwork ──► shamrock-leads /api/portal/*
    │                 (staff-issued DocuSeal only; this app does not create the packet)
    └─ status, payment, check-in, updates, defendant
                  └──► /api/miniapp ──► GAS (verified Telegram initData; lookups use the Telegram-verified phone)
```

`/api/send-paperwork` returns HTTP 409 `DIRECT_PAPERWORK_RETIRED`. It does not forward data, create a packet, or send SMS or email.

`/api/status` returns HTTP 410 and points callers at `/api/miniapp`.

GAS is a downstream path for those mini-app actions and for some voice-tool relays. It is not the system of record. The `/exec` URL is the Netlify env var `GAS_WEB_APP_URL` (legacy alias `GAS_ENDPOINT`). This repo does not pin a GAS deployment id, and the browser has no GAS URL fallback. If the URL or `GAS_API_KEY` is missing, `/api/miniapp` returns 503 and forwards nothing.

DocuSeal (`https://sign.shamrockbailbonds.biz`) is the signing host. Packets are staff-issued in shamrock-leads. SignNow is retired.

---

## Repo layout

```
shamrock-telegram-app/
├── index.html                 # Hub
├── intake/ defendant/ documents/ paperwork/ payment/ status/ updates/
├── shared/brand.js            # Telegram helpers. gasPost() always calls /api/miniapp
├── shared/theme.css
├── netlify/functions/         # 22 functions + shared/
├── netlify/edge-functions/    # 7 edge functions
├── netlify.toml               # headers, redirects, edge routes
└── netlify/lib/brendan-assistant-greeting.js
```

`shared/brand.js` keeps form drafts in `sessionStorage` (`saveFormSession`). There is no `SHAMROCK_GAS_ENDPOINT` in the client.

---

## Netlify functions

Routes come from `config.path` or from `netlify.toml`. Shared code is `netlify/functions/shared/` (`ai-client.mjs`, `crm-intake.mjs`, `rate-limiter.mjs`, `telegram-init-data.mjs`).

| Function | Route | Role |
|----------|-------|------|
| `crm-intake.mjs` | `POST /api/crm-intake` | Verify Telegram `initData`, then submit to shamrock-leads. CRM failure returns `crm_failed` and does not call GAS. 20 requests / 10 min per Telegram user. |
| `miniapp-gas.mjs` | `POST /api/miniapp` | Verify `initData`, then forward an allowlisted action to GAS with the API key server-side. Lookups: 10 / 10 min. Writes: 30 / 10 min. Rate-limit store errors fail closed (503). |
| `paperwork-proxy.mjs` | `POST /api/paperwork` | Proxy PIN, ID, selfie, and remaining-fields to shamrock-leads `/api/portal/*`. Does not create a packet. |
| `send-paperwork.mjs` | `POST /api/send-paperwork` | Retired. HTTP 409 `DIRECT_PAPERWORK_RETIRED`. |
| `status-proxy.mjs` | `POST /api/status` | Retired. HTTP 410. Use `/api/miniapp`. |
| `ai-concierge.mjs` | `POST /api/chat` | AI Concierge chat, `gpt-4o-mini`, streamed. 10/min. |
| `charge-analyzer.mjs` | `POST /api/charges` | Charge explanation. Default rate limit 20/min. |
| `document-explainer.mjs` | `POST /api/explain` | Plain-language document explanation. 20/min. |
| `intake-summarizer.mjs` | `POST /api/summarize` | Intake summary. 20/min. |
| `translate.mjs` | `POST /api/translate` | Translation. 20/min. |
| `smart-notify.mjs` | `POST /api/notify` | Notification copy. 20/min. |
| `risk-score.mjs` | `POST /api/risk-score` | Flight-risk JSON via Grok. A score is not a decision to write or deny a bond. 20/min. |
| `notify-bondsman.mjs` | `POST /api/notify-bondsman` | Opens a shamrock-leads intake, then still forwards the callback to GAS. |
| `elevenlabs-postcall.mjs` | `POST /api/elevenlabs-postcall` | Posts the call JSON to shamrock-leads `/api/paperwork/shannon/post-call` and to GAS. |
| `gas-tool.mjs` | `POST /api/gas-tool` | ElevenLabs → GAS relay. Fail closed (503) until `EL_TOOL_RELAY_SECRET` is set. Allowlist is in the file. |
| `shannon-tool.mjs` | `POST /api/shannon-tool` | Relay for `send_sms`, `schedule_callback`, `check_caller_history` only. Fail closed until `SHANNON_TOOL_SECRET` is set. |
| `checkin-geo-alert.mjs` | `POST /api/checkin-geo-alert` | Check-in geo alert. |
| `court-reminder.mjs` | scheduled `@hourly` | Court-date reminder pass through GAS. |
| `daily-briefing.mjs` | scheduled `0 12 * * *` | Ops briefing through GAS. |
| `engagement-watchdog.mjs` | scheduled `0 */2 * * *` | Unconfirmed court dates. |
| `sentiment-watchdog.mjs` | scheduled `0 */4 * * *` | Message sentiment flags. |
| `compliance-digest.mjs` | `/api/compliance-digest` | Unscheduled. Returns 410 unless `COMPLIANCE_DIGEST_ENABLED` is the string `true`. |

`/api/miniapp` write actions: `telegram_mini_app_intake`, `telegram_mini_app_upload`, `telegram_payment_log`, `telegram_checkin_log`, `telegram_client_update`.

`/api/miniapp` lookups (Telegram-verified phone only): `telegram_payment_lookup`, `telegram_status_lookup`. `telegram_document_lookup` returns 503 and does not call GAS. A case number is refused.

---

## Edge functions

| Function | Path | Role |
|----------|------|------|
| `elevenlabs-init.js` | `/api/elevenlabs-init` | Conversation start. Memory lookup is shamrock-leads `/api/agent-brain/memory/lookup`. Greeting comes from `brendan-assistant-greeting.js`. Does not call GAS. |
| `twilio-voice-inbound.js` | `/api/twilio-voice` | Inbound voice. Default agent is Brendan. Eric's id is retired and is never selected. This file does not swap the call to Sofia. Whitelisted callers ring the office first. |
| `twilio-voice-fallback.js` | `/api/twilio-voice-fallback` | Office ring if the primary voice webhook is down. |
| `twilio-transfer-office.js` | `/api/twilio-transfer-office` | Live transfer to the office. |
| `county-detect.js` | `/*` | County header for Lee, Collier, Charlotte, Hendry, Glades, Sarasota, and DeSoto. Skips `/api/*`. |
| `language-detect.js` | `/*` | `Accept-Language` header for es, ht, fr, pt. |
| `gas-proxy.js` | `/api/gas-proxy` | Server-side Wix → GAS proxy. Requires `GAS_WEB_APP_URL`. The browser does not use this. |

---

## Voice and chat

Inbound calls use `resolveInboundAgentId` in `twilio-voice-inbound.js`. That function returns Brendan (`agent_2001kjth4na5ftqvdf1pp3gfb1cb`) when `ELEVENLABS_AGENT_ID` is empty or is the retired Eric id (`agent_5601kjwvbc4pf92snj0yr44fbpvd`). Any other configured id is used as-is. Sofia (`agent_9601kjzhjr9sfrct4c40c0eat5rz`) is recognized by `elevenlabs-init.js` so a Spanish session does not get Brendan's greeting override. This repo does not switch the Twilio register-call agent id to Sofia.

The web chat persona is the AI Concierge in `ai-concierge.mjs` (`gpt-4o-mini`), not the voice greeting.

---

## Deployment

- Netlify publishes `.` from `main`. Build command: `npm install` (Node 22, see `.nvmrc`).
- Tests: `npm test` (`node --test tests/*.mjs`).
- Static JS/CSS cache: 1 hour (`netlify.toml`). Images: 1 year.
- Do not put secrets in the client. Env var **names** used by this repo:

`GAS_WEB_APP_URL`, `GAS_ENDPOINT` (legacy alias), `GAS_API_KEY`, `LEADS_INTERNAL_TOKEN`, `SHANNON_LEADS_URL`, `LEADS_API_URL`, `CRM_API_URL`, `OPENAI_API_KEY`, `OPENAI_BASE_URL`, `GROK_API_KEY`, `ELEVENLABS_API_KEY`, `ELEVENLABS_AGENT_ID`, `ELEVENLABS_TOOL_SECRET`, `EL_TOOL_RELAY_SECRET`, `SHANNON_TOOL_SECRET`, `SEND_PAPERWORK_SECRET`, `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_VOICE_WEBHOOK_URL`, `SHANNON_LIVE`, `TELEGRAM_BOT_TOKEN`, `COMPLIANCE_DIGEST_ENABLED`.

There is no `GAS_WEBHOOK_URL` and no `SLACK_WEBHOOK_URL` in this repo. Staff alerts that exist are sent server-side (GAS `post_slack_message`), not from the browser.

---

## Related repos

| Repo | Relation to this app |
|------|----------------------|
| [shamrock-leads](https://github.com/Shamrock2245/shamrock-leads) | Super CRM. System of record for leads, cases, and paperwork state. Clerk-of-court case tracking is specced there (PR #368). |
| [shamrock-bail-portal-site](https://github.com/Shamrock2245/shamrock-bail-portal-site) | Wix site. Wix only collects and displays; it is not the system of record. GAS sources live there, not in this repo. |
| [swfl-arrest-scrapers](https://github.com/Shamrock2245/swfl-arrest-scrapers) | Not a dependency of this app. Scrapers fail closed: no guessed data, and a blocked source stays off until its source contract is proven. |
| [shamrock-node-red](https://github.com/Shamrock2245/shamrock-node-red) | Not called by this repo. |

This repo does not contain `backend-gas/`. Do not guess GAS file sizes or a clasp deployment number from here.
