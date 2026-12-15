# TOOLS — What this repo can call

Checked against `netlify.toml` and the function files. Env vars are names only.

System of record for leads, cases, and paperwork state: `Shamrock2245/shamrock-leads`.  
Pages only collect and display. Secrets stay in Netlify.

---

## External systems

| System | Role here | Auth env (names) | Base |
|--------|-----------|------------------|------|
| shamrock-leads | Intake, paperwork portal, voice memory, post-call | `GAS_API_KEY` or `LEADS_INTERNAL_TOKEN`. Paperwork proxy uses the leads base URL, not that key. | `SHANNON_LEADS_URL` or `LEADS_API_URL` or `CRM_API_URL`, else `https://leads.shamrockbailbonds.biz` |
| Google Apps Script | Downstream copy for `/api/miniapp` and some relays | `GAS_WEB_APP_URL` (alias `GAS_ENDPOINT`), `GAS_API_KEY` | Server only. No client constant. |
| OpenAI | Concierge, charges, explain, summarize, translate, smart-notify, some digests | `OPENAI_API_KEY`, optional `OPENAI_BASE_URL` | OpenAI SDK default, or that base URL |
| Grok / xAI | `risk-score` (falls back to `OPENAI_API_KEY` if `GROK_API_KEY` is unset) | `GROK_API_KEY` | `https://api.x.ai/v1` |
| ElevenLabs | Inbound voice register-call | `ELEVENLABS_API_KEY`, `ELEVENLABS_AGENT_ID` | `https://api.elevenlabs.io/v1/convai/twilio/register-call` |
| Twilio | Inbound voice signature and office transfer | `TWILIO_AUTH_TOKEN`, `TWILIO_ACCOUNT_SID`, optional `TWILIO_VOICE_WEBHOOK_URL` | Used from edge functions |
| DocuSeal | Staff-issued signing pages the paperwork app embeds | Staff session in shamrock-leads | `https://sign.shamrockbailbonds.biz` |
| SwipeSimple | Payment link opened by the payment page | None in this repo | `SHAMROCK_PAYMENT_LINK` in `shared/brand.js` |

SignNow is retired. This repo has no Slack webhook env var. Alerts that go to Slack are GAS `post_slack_message` from the server.

Not used by this code: `GAS_WEBHOOK_URL`, `SLACK_WEBHOOK_URL`, `TWILIO_PHONE_NUMBER`, `TELEGRAM_WEBHOOK_SECRET`.

---

## Functions (`netlify/functions/`)

Default IP rate limit is 20 requests per 60 seconds where `checkRateLimit` is used. Exceptions are noted.

| File | Route | Notes |
|------|-------|-------|
| `ai-concierge.mjs` | `POST /api/chat` | AI Concierge, `gpt-4o-mini`, SSE. 10/min. |
| `charge-analyzer.mjs` | `POST /api/charges` | Charge analysis. |
| `checkin-geo-alert.mjs` | `POST /api/checkin-geo-alert` | Geo alert. Telegram `initData` or `X-GAS-API-Key`. |
| `compliance-digest.mjs` | `/api/compliance-digest` | No schedule. 410 unless `COMPLIANCE_DIGEST_ENABLED` is `true`. |
| `court-reminder.mjs` | scheduled `@hourly` | Also redirected at `/api/court-reminder`. |
| `crm-intake.mjs` | `POST /api/crm-intake` | shamrock-leads `/api/intake/submit`. 20 per 10 min per Telegram user. Does not call GAS. |
| `daily-briefing.mjs` | scheduled `0 12 * * *` | Also `/api/daily-briefing`. |
| `document-explainer.mjs` | `POST /api/explain` | |
| `elevenlabs-postcall.mjs` | `POST /api/elevenlabs-postcall` | shamrock-leads `/api/paperwork/shannon/post-call` and GAS. |
| `engagement-watchdog.mjs` | scheduled `0 */2 * * *` | Also `/api/engagement-watchdog`. |
| `gas-tool.mjs` | `POST /api/gas-tool` | Fail closed without `EL_TOOL_RELAY_SECRET`. Allowlist in the file (13 tool names, including `send_paperwork` forwarded to GAS — not the retired HTTP route). |
| `intake-summarizer.mjs` | `POST /api/summarize` | |
| `miniapp-gas.mjs` | `POST /api/miniapp` | See actions below. Lookups 10 / 10 min, writes 30 / 10 min, per Telegram user. Store errors fail closed. |
| `notify-bondsman.mjs` | `POST /api/notify-bondsman` | shamrock-leads intake, then GAS even if the CRM call failed. Checks `SEND_PAPERWORK_SECRET` only when that env var is set (does not fail closed when it is unset). |
| `paperwork-proxy.mjs` | `GET` or `POST /api/paperwork` | shamrock-leads `/api/portal/send-pin`, `verify-pin`, `session`, `id-ocr`, `selfie`, `remaining-fields`. |
| `risk-score.mjs` | `POST /api/risk-score` | Grok. Score only; not a bond decision. |
| `send-paperwork.mjs` | `POST /api/send-paperwork` | **Retired.** 409 `DIRECT_PAPERWORK_RETIRED`. Sends nothing. |
| `sentiment-watchdog.mjs` | scheduled `0 */4 * * *` | Also `/api/sentiment-watchdog`. |
| `shannon-tool.mjs` | `POST /api/shannon-tool` | Fail closed without `SHANNON_TOOL_SECRET`. Allowlist: `send_sms`, `schedule_callback`, `check_caller_history`. |
| `smart-notify.mjs` | `POST /api/notify` | |
| `status-proxy.mjs` | `POST /api/status` | **Retired.** 410. Use `/api/miniapp`. |
| `translate.mjs` | `POST /api/translate` | |

### `/api/miniapp` actions

Writes: `telegram_mini_app_intake`, `telegram_mini_app_upload`, `telegram_payment_log`, `telegram_checkin_log`, `telegram_client_update`.

Lookups (verified phone only): `telegram_payment_lookup`, `telegram_status_lookup`.

`telegram_document_lookup` returns 503 and does not call GAS. `caseNumber` returns 403.

### Shared modules

| Module | Role |
|--------|------|
| `shared/ai-client.mjs` | OpenAI/Grok clients, `GAS_ENDPOINT`, `gasApiKey()`, CORS, `checkRateLimit` |
| `shared/crm-intake.mjs` | `submitCrmIntake`, `scanIdImage`, leads base URL |
| `shared/rate-limiter.mjs` | Blobs sliding window. Default fail-open. `/api/miniapp` opts into fail-closed. |
| `shared/telegram-init-data.mjs` | `initData` and contact HMAC checks |

---

## Edge functions (`netlify/edge-functions/`)

| File | Path | Role |
|------|------|------|
| `elevenlabs-init.js` | `/api/elevenlabs-init` | Brendan greeting. Memory: shamrock-leads `/api/agent-brain/memory/lookup`. No GAS. |
| `twilio-voice-inbound.js` | `/api/twilio-voice` | Registers Brendan unless `ELEVENLABS_AGENT_ID` is some other non-Eric id. Does not swap the agent to Sofia. Eric id is retired. `SHANNON_LIVE=false`, or a whitelisted caller, rings the office first. `buildDialTwiML` can still redirect to the AI after that dial. |
| `twilio-voice-fallback.js` | `/api/twilio-voice-fallback` | Office ring. |
| `twilio-transfer-office.js` | `/api/twilio-transfer-office` | Live transfer. Auth: `ELEVENLABS_TOOL_SECRET` or `GAS_API_KEY`. |
| `county-detect.js` | `/*` | Seven counties. Skips `/api/*`. |
| `language-detect.js` | `/*` | es, ht, fr, pt. |
| `gas-proxy.js` | `/api/gas-proxy` | Wix server → GAS. Errors if `GAS_WEB_APP_URL` is unset. |

---

## Client helpers (`shared/brand.js`)

| Symbol | Behavior |
|--------|----------|
| `initTelegram`, `initTheme`, `toggleTheme` | Telegram SDK and theme (`localStorage` key `shamrock-theme` only) |
| `formatPhone`, `isValidEmail`, `isValidPhone` | Input checks |
| `gasPost` | Ignores the endpoint argument. POST `/api/miniapp`. |
| `miniappPost`, `miniappLookup` | Same API. Lookups request a Telegram contact. |
| `captureLocationTiered` | Telegram, coarse, and GPS. First success wins. |
| `saveFormSession`, `loadFormSession`, `clearFormSession` | `sessionStorage` |
| `debounce` | Default 300ms |
| `SHAMROCK_PHONE` | `(239) 332-2245` |
| `SHAMROCK_MINIAPP_API` | `/api/miniapp` |
| `SHAMROCK_PAYMENT_LINK` | SwipeSimple URL in that file |

There is no `SHAMROCK_GAS_ENDPOINT`.

---

## Env var names

| Name | Used by |
|------|---------|
| `OPENAI_API_KEY`, `OPENAI_BASE_URL` | AI functions |
| `GROK_API_KEY` | `risk-score` |
| `GAS_WEB_APP_URL`, `GAS_ENDPOINT` | Anything that forwards to GAS |
| `GAS_API_KEY` | Mini-app forward, CRM key fallback, some edge auth |
| `LEADS_INTERNAL_TOKEN` | CRM key if `GAS_API_KEY` is unset |
| `SHANNON_LEADS_URL`, `LEADS_API_URL`, `CRM_API_URL` | Leads base URL |
| `ELEVENLABS_API_KEY`, `ELEVENLABS_AGENT_ID` | Voice register-call. Empty or the retired Eric id resolves to Brendan. |
| `ELEVENLABS_TOOL_SECRET` | Optional `?secret=` on GAS tool forwards. Also post-call CRM key and transfer auth. |
| `EL_TOOL_RELAY_SECRET` | Required bearer for `/api/gas-tool` |
| `SHANNON_TOOL_SECRET` | Required bearer for `/api/shannon-tool` |
| `SEND_PAPERWORK_SECRET` | `notify-bondsman` when set. The retired send-paperwork route does not send. |
| `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_VOICE_WEBHOOK_URL` | Voice edge |
| `SHANNON_LIVE` | `false` rings the office before the AI |
| `TELEGRAM_BOT_TOKEN` | `initData` HMAC |
| `COMPLIANCE_DIGEST_ENABLED` | Must be `true` or the digest returns 410 |

See [MEMORY.md](./MEMORY.md) and [AGENTS.md](./AGENTS.md).
