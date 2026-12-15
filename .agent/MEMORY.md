# MEMORY — Rules that match the code

Do not drift from these unless the code has changed and this file is updated in the same change.

---

## Company contact

Do not invent company details.

| Field | Where this repo defines it |
|-------|----------------------------|
| Company | Shamrock Bail Bonds |
| Office phone in the client | `SHAMROCK_PHONE` in `shared/brand.js`: `(239) 332-2245` |
| Inbound voice line | `SHANNON_LINE` in `shared/office-ring-targets.js`: `(727) 295-2245`. Office ring must not dial this number. |
| Address, other lines | Not defined as constants in this repo. Do not guess them. |

---

## Never

| Rule | Why |
|------|-----|
| Treat this repo, GAS, or Google Sheets as the system of record | `shamrock-leads` is the Super CRM for leads, cases, and paperwork state. |
| Put secrets or the GAS `/exec` URL in page JS | Pages call `/api/miniapp`, `/api/crm-intake`, or `/api/paperwork`. Keys stay in Netlify env. |
| Call GAS with `mode: 'no-cors'` | Opaque responses. Use `gasPost()` / `miniappPost()`, which hit `/api/miniapp`. |
| Hardcode a GAS deployment number | `@517` / `@518` are not in this code. Server uses `GAS_WEB_APP_URL` only. Missing URL fails closed. |
| Create a DocuSeal packet, signing link, or client SMS from a mini app or from `/api/send-paperwork` | That route returns 409 `DIRECT_PAPERWORK_RETIRED`. Packets are staff-issued in shamrock-leads. SignNow is retired. |
| Use the Eric agent id for inbound calls | `twilio-voice-inbound.js` treats it as retired and answers as Brendan. |
| Log a full name together with charges, SSNs, or booking photos | Production logs stay coarse. |
| Show the text `Loading...` as the loading state | Skeleton shimmer in `shared/theme.css`. |
| Invent scraper hits or clerk-of-court rows here | This app does not scrape. Scrapers fail closed. Clerk tracking is shamrock-leads PR #368. |
| Commit `.env` files | `.env` is gitignored. |

---

## Always

| Rule | Detail |
|------|--------|
| Clipboard | Telegram (and Wix) collect and display. Case, lead, and paperwork decisions stay in shamrock-leads. |
| `gasPost(endpoint, payload)` | Still the client helper. The endpoint argument is ignored. It POSTs JSON to `/api/miniapp` with `initData`. |
| Lookups | `miniappLookup`. The server keeps only the Telegram-verified phone. |
| Intake | `/api/crm-intake` first. GAS only after `crm_failed`, once, through `/api/miniapp`. |
| Paperwork | `/api/paperwork` only. Embed a staff-issued DocuSeal link. Never create one. |
| Form drafts | `saveFormSession` / `loadFormSession` (`sessionStorage`). |
| Tap targets | At least 44px. |
| Phone debounce | `debounce()` in `brand.js` defaults to 300ms. |
| `brand.js` before `app.js` | Pages depend on `gasPost`, `miniappPost`, `formatPhone`, `tg`. |
| Fail closed | Missing GAS URL, GAS key, `EL_TOOL_RELAY_SECRET`, or `SHANNON_TOOL_SECRET` means no forward. `/api/miniapp` rate-limit store errors return 503. Do not fill missing case data with a guess. |
| DocuSeal | Sole signing host in this app: `https://sign.shamrockbailbonds.biz`. Staff-issued in shamrock-leads. |

---

## Architecture

1. **shamrock-leads** owns leads, cases, and paperwork state (Match → BondCase → surety → POA → staff approval → DocuSeal).
2. **Netlify functions** in this repo format, authenticate, rate-limit, and proxy. They are not the CRM.
3. **GAS** is a downstream copy for allowlisted mini-app actions and for the tool relays that still target it. Sheet names are not defined in this repo.
4. **Edge** is for voice init, call routing, county header, and language header.
5. **Wix** collects and displays, then calls server routes (`/api/gas-proxy` is server-side). It does not issue DocuSeal packets.

Pipeline for anything new: collect → server route → shamrock-leads. A GAS copy is optional and never the record.

---

## Technical specifics

| Topic | Value in this repo |
|-------|--------------------|
| Client mini-app API | `/api/miniapp` (`SHAMROCK_MINIAPP_API`) |
| GAS env | `GAS_WEB_APP_URL` (alias `GAS_ENDPOINT`). No hardcoded fallback in `netlify/functions/shared/ai-client.mjs`. |
| GAS body from the server | `text/plain` JSON where those callers set it |
| Client content type to `/api/miniapp` | `application/json` |
| Module system | `"type": "module"` in `package.json` |
| Function bundler | esbuild (`netlify.toml`) |
| Edge runtime | Deno |
| Rate limit store | `@netlify/blobs` store `rate-limits` |
| Lighthouse thresholds | Perf 0.6, a11y 0.8, best practices 0.8, SEO 0.7 (`netlify.toml`) |
| Node | 22 (`.nvmrc`, CI) |
| Tests | `npm test` |

`shared/ai-client.mjs` at the repo root does not exist. The file is `netlify/functions/shared/ai-client.mjs`.

---

## Already fixed (do not revert)

- `gasPost` no longer calls GAS from the browser.
- `no-cors` is not the mini-app fetch mode.
- `formatPhone` lives in `brand.js`.
- Document lookup does not pretend GAS has a handler.
- `/api/send-paperwork` does not send.

See [TOOLS.md](./TOOLS.md) and [AGENTS.md](./AGENTS.md).
