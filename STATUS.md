# shamrock-telegram-app — STATUS

> **Last verified against this repo:** 2026-12-15  
> **Repo:** `Shamrock2245/shamrock-telegram-app`  
> **Hosting:** Netlify. Public site `https://shamrock-telegram.netlify.app`  
> **Role:** Telegram clipboard plus thin Netlify relays. Not the Super CRM.

`Shamrock2245/shamrock-leads` is the Super CRM and the system of record for leads, cases, and paperwork state.

Telegram pages collect and display. They do not hold secrets, create DocuSeal packets, or decide bonds. Business rules for leads, cases, and paperwork live in shamrock-leads. Wix (in `shamrock-bail-portal-site`) is the same kind of clipboard, not a backend.

Clerk-of-court case tracking is specced in shamrock-leads (PR #368). Do not build it in this repo.

This repo does not call scrapers. Scrapers fail closed (no guessed or invented data; a blocked source stays off until its source contract is proven) and are not a dependency here.

---

## Pages

| Surface | Path | Code-backed behavior |
|---------|------|----------------------|
| Intake | `/intake/` | CRM first via `/api/crm-intake`. On `crm_failed`, one GAS save through `/api/miniapp`. CRM payload does not set surety. The GAS fallback sends `surety_id` from the form, or `osi` when the form is empty. Only shamrock-leads may validate or assign surety for a packet. |
| Paperwork | `/paperwork/` | `/api/paperwork` → shamrock-leads `/api/portal/*` (send-pin, verify-pin, session, id-ocr, selfie, remaining-fields). Embeds a staff-issued DocuSeal `/s/{slug}` on `sign.shamrockbailbonds.biz`. Never creates a packet. |
| Documents | `/documents/` | Does not create or open a signing session. `telegram_document_lookup` returns 503 `document_lookup_unavailable` and does not call GAS. |
| Status | `/status/` | `telegram_status_lookup` on the Telegram-verified phone only. Case-number lookup returns 403. |
| Payment | `/payment/` | SwipeSimple link plus `telegram_payment_log` / `telegram_checkin_log` through `/api/miniapp`. |
| Defendant | `/defendant/` | Status lookup, check-in, upload, and contact update through `/api/miniapp`. |
| Updates | `/updates/` | `telegram_client_update`, including anonymous tips, through `/api/miniapp`. |
| Send paperwork | `POST /api/send-paperwork` | HTTP 409 `DIRECT_PAPERWORK_RETIRED`. No packet, email, or SMS. |

Form drafts use `sessionStorage` in `shared/brand.js`, not `localStorage`.

---

## Server routes that matter

| Route | Status in code |
|-------|----------------|
| `POST /api/crm-intake` | Verifies Telegram `initData`, submits to shamrock-leads `/api/intake/submit`. Does not call GAS. Missing CRM key fails the submit. |
| `POST /api/miniapp` | The only mini-app path to GAS. Key stays server-side. Missing `GAS_WEB_APP_URL` or `GAS_API_KEY` → 503, nothing forwarded. Blobs errors on this route fail closed. |
| `POST /api/paperwork` | Proxy to shamrock-leads portal routes. Default base `https://leads.shamrockbailbonds.biz` (`LEADS_API_URL` or `CRM_API_URL`). |
| `POST /api/elevenlabs-postcall` | JSON to shamrock-leads `/api/paperwork/shannon/post-call` and to GAS. |
| `POST /api/gas-tool` | GAS relay for an allowlist that still includes a tool named `send_paperwork`. This is not the retired `/api/send-paperwork` route. Fail closed until `EL_TOOL_RELAY_SECRET` is set. |
| `POST /api/shannon-tool` | GAS relay for `send_sms`, `schedule_callback`, `check_caller_history` only. Fail closed until `SHANNON_TOOL_SECRET` is set. |
| `POST /api/status` | HTTP 410. Use `/api/miniapp`. |
| `POST /api/notify-bondsman` | shamrock-leads intake, then still forwards the callback to GAS. |
| Voice init | `elevenlabs-init.js` reads memory from shamrock-leads `/api/agent-brain/memory/lookup`. It does not call GAS. Greeting is Brendan's, from `netlify/lib/brendan-assistant-greeting.js`. |

Inbound voice (`twilio-voice-inbound.js`) registers Brendan when `ELEVENLABS_AGENT_ID` is empty or is the retired Eric id. Another configured id is used as-is. This file does not swap the agent to Sofia. `elevenlabs-init.js` skips Brendan's greeting when the session is already Sofia (`agent_9601kjzhjr9sfrct4c40c0eat5rz`) or `lang=es`.

`compliance-digest.mjs` has no schedule and returns 410 unless `COMPLIANCE_DIGEST_ENABLED` is exactly `true`.

The function and env-var list is in `README.md` and `.agent/TOOLS.md`.

---

## What this repo does not pin

- No GAS deployment number. `@517` and `@518` are not in this code. Set `GAS_WEB_APP_URL` in Netlify. Do not hardcode an `/exec` URL in the client.
- No `backend-gas/` tree. Those sources are not in this repository.
- Production env values are not in git. This file does not claim which Netlify keys are populated.

---

## Related repos

| Repo | Role for this app |
|------|-------------------|
| `shamrock-leads` | System of record for leads, cases, and paperwork state. Clerk-of-court tracking: PR #368. |
| `shamrock-bail-portal-site` | Wix clipboard. GAS sources live there. This app does not vendor them. |
| `swfl-arrest-scrapers` | Not called here. Fail closed. |
| `shamrock-node-red` | Not called here. |

---

## Data flow

```
Telegram page
    collect / display only
        │
        ├─ /api/crm-intake  → shamrock-leads   (intake system of record)
        ├─ /api/paperwork   → shamrock-leads portal → staff-issued DocuSeal
        └─ /api/miniapp     → GAS               (downstream copy of allowlisted actions)
```
