---
description: Deploy the Telegram Mini App to Netlify
---

# Telegram App Netlify Deployment

Netlify deploys `main`. Publish directory is `.`. Build command is `npm install`. Node is 22.

Do not push this workflow's branch straight to `main`. Open a pull request.

### 1. Check the diff

```bash
git status
git diff --stat
```

### 2. Test

```bash
npm test
```

`npm test` runs `node --test tests/*.mjs`.

### 3. After the PR merges to `main`

Netlify builds from that push. Confirm the public site:

- https://shamrock-telegram.netlify.app

### 4. Smoke the mini apps

From the Telegram bot, open intake, paperwork, payment, and status.

- Intake should reach `/api/crm-intake`, not a GAS URL in the browser.
- Paperwork should reach `/api/paperwork` and must not create a packet.
- Status lookup is the caller's Telegram phone via `/api/miniapp`.
- `POST /api/send-paperwork` should stay HTTP 409.
