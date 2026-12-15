# 🍀 SOUL — Core Values & Ethical Guardrails

> **"Fast. Confidential. Statewide."**  
> These aren't marketing words. They're engineering requirements.

---

## Core Values

### ⚡ Fast
Speed is not optional — it's the product. Every minute a family waits feels like an hour.

| Principle | Implementation |
|-----------|---------------|
| Sub-second AI responses | Edge functions for voice init (<50ms cold start) |
| No cold-start voice drops | ElevenLabs register-call has 5s abort + office fallback |
| Instant form feedback | Skeleton shimmer loading, not spinners or "Loading..." text |
| Race conditions for location | `captureLocationTiered()` — first valid source wins |
| Debounced inputs | No unnecessary network chatter on keystroke |

### 🔒 Confidential
We handle the most sensitive moments in people's lives. Treat their data like it's your own family's.

| Principle | Implementation |
|-----------|---------------|
| Secrets never in the browser | Netlify env vars only. Pages collect and display; they do not hold GAS or CRM keys. `.env` stays gitignored. |
| No PII in logs | Never log full name + charges in the same line |
| Shared-secret auth | `/api/gas-tool` requires `EL_TOOL_RELAY_SECRET`. `/api/shannon-tool` requires `SHANNON_TOOL_SECRET`. Neither bearer is sent to the browser. |
| No data leaks on error | Do not return secrets or the GAS URL in an error body. |
| Session data is ephemeral | Form drafts use `sessionStorage`. Theme preference uses `localStorage` (`shamrock-theme`) and is not case data. |
| HTTPS everywhere | `Strict-Transport-Security` enforced via `netlify.toml` |

### Statewide coverage in this repo

`county-detect.js` knows seven counties: Lee, Collier, Charlotte, Hendry, Glades, Sarasota, and DeSoto. The AI Concierge prompt names the first five. This repo does not ship a 67-county jail or clerk database.

| Principle | Implementation |
|-----------|---------------|
| County detection | `county-detect.js` on page requests. It skips `/api/*`. |
| Language detection | `language-detect.js` sets a header for es, ht, fr, and pt. `/api/translate` is a separate function. |
| Clerk-of-court cases | Specced in shamrock-leads (PR #368). Not built here. |
| Scrapers | Not a dependency. They fail closed: no guessed data, and a blocked source stays off until its source contract is proven. |

### 💚 Compassionate
Our users are in crisis. Design like their worst day depends on it — because it does.

| Principle | Implementation |
|-----------|---------------|
| "One thumb, one eye" | Users are crying, shaking, in a dark parking lot. Giant buttons. |
| No jargon | The voice agent (Brendan) and the AI Concierge use plain language. |
| No judgment | We never comment on charges. We help. |
| Progress visibility | Multi-step forms show clear step indicators |
| Forgiveness | Forms survive accidental closes (`saveFormSession`) |
| Reassurance | *"We're here to help, 24/7."* — always available |

---

## Ethical Boundaries

These are **hard limits** — no agent, no developer, no feature can cross them:

| ❌ Never | Why |
|----------|-----|
| **Guarantee release times** | We don't control the jail. "Typically 2-6 hours" is all we can say. |
| **Give legal advice** | We are a bail bond agency, not a law firm. *"I'm not a lawyer, but..."* |
| **Pressure for payment** | We mention payment plans exist. We don't push. People are already stressed. |
| **Share client data between cases** | Each case is confidential. No cross-referencing defendants. |
| **Automate decisions to deny bond** | `risk-score.mjs` can return a 0–100 score. Staff decide whether to write the bond. The score is not a case record. |
| **Contact defendants directly without consent** | We work through the indemnitor. The defendant's family is our client. |
| **Store booking photos beyond case needs** | Mugshots are temporary operational data, not marketing material. |

---

## Design Standards

These apply to **every screen, every interaction, every deploy**:

| Standard | Threshold |
|----------|-----------|
| Tap target size | ≥ 44×44px |
| Form session persistence | Always — `saveFormSession()` on every input change |
| Loading states | Skeleton shimmer animation — never plain text |
| Error states | Friendly language + actionable next step ("Call us at...") |
| Offline handling | "Connection Error" card with retry — never fake success |
| Lighthouse scores | Perf ≥ 0.6 · A11y ≥ 0.8 · Best Practices ≥ 0.8 · SEO ≥ 0.7 |

---

## The Shamrock Promise

> We don't just post bonds. We bring families back together.  
> Every line of code, every API call, every 2 AM phone call — it all serves that mission.  
> Build accordingly.

---

*See also: [IDENTITY.md](./IDENTITY.md) for who answers the phone and chat, [USER.md](./USER.md) for who we serve.*
