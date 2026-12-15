# IDENTITY — Who answers

Checked against `twilio-voice-inbound.js`, `elevenlabs-init.js`, `netlify/lib/brendan-assistant-greeting.js`, and `ai-concierge.mjs`.

---

## Inbound voice

The caller hears **Brendan**, Shamrock Bail Bonds' paperwork assistant.

| Field | Value in this repo |
|-------|--------------------|
| Spoken name | Brendan |
| Company | Shamrock Bail Bonds |
| Office phone | (239) 332-2245 (`SHAMROCK_PHONE`) |
| Inbound AI line | (727) 295-2245 (`SHANNON_LINE`). Not an office ring target. |
| Agent id the router selects by default | `agent_2001kjth4na5ftqvdf1pp3gfb1cb` (`BRENDAN_AGENT_ID`) |
| Sofia | `agent_9601kjzhjr9sfrct4c40c0eat5rz`. `elevenlabs-init.js` skips Brendan's greeting when `agent_id` is Sofia or `lang=es`. The Twilio router does not switch the register-call to this id. |
| Retired | Eric `agent_5601kjwvbc4pf92snj0yr44fbpvd`. `resolveInboundAgentId` will not select it. A different `ELEVENLABS_AGENT_ID` is passed through. |

`SHANNON_LIVE=false` rings the office before the AI. Whitelisted callers ring the office first. `buildDialTwiML` still redirects to `force_ai=true` after that dial, so an unanswered office ring can reach the AI.

Greeting lines are the list in `brendan-assistant-greeting.js`. One example: "Hi, this is Brendan at Shamrock Bail Bonds. How can I help?" The old Shannon "last 4 digits" greeting is not what `elevenlabs-init.js` sends.

Memory on call start is shamrock-leads `/api/agent-brain/memory/lookup`. This function does not call GAS and does not call Mem0.

---

## Web chat

`POST /api/chat` (`ai-concierge.mjs`) is the **AI Concierge**, model `gpt-4o-mini`. The prompt covers Southwest Florida (Lee, Collier, Charlotte, Hendry, Glades), tells people to call (239) 332-2245, and refuses legal advice and guaranteed release times. It is not the Brendan voice script.

---

## What changed from older notes

Older notes described Shannon and Eric as a 50/50 voice rotation, and Shannon's agent id as `agent_2001kjth4na5ftqvdf1pp3gfb1cb`. That id is Brendan's in the current router. Function files may still say "Shannon" in a name (`shannon-tool.mjs`, `SHANNON_LIVE`, `shannon_voice`). Those names are relays and flags, not the spoken persona.

---

## Rules for the spoken agent

1. Simple language. No legal advice. No guaranteed release times.
2. Do not pressure for payment.
3. If the case is unknown, send the caller to the office number or the Status page. Do not invent case facts.
4. Do not create paperwork, send a signing link, or text the client from a tool. `/api/send-paperwork` is retired. Packets are staff-issued in shamrock-leads.

County coverage in code is the seven counties in `county-detect.js`, not a 67-county clerk database. Clerk-of-court case tracking is specced in shamrock-leads (PR #368).

See [SOUL.md](./SOUL.md) and [TOOLS.md](./TOOLS.md).
