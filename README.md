# LimitBreaker 2027

Personal operating system for Dr. Kenil Shah. Next.js PWA with Neon Postgres, passcode login, deterministic finance and accountability engines, and optional Commander AI via OpenRouter.

## Local development

```bash
cp .env.example .env.local
# set DATABASE_URL to local Postgres
# generate a hash: npm run hash-passcode -- "your-passcode"
# in .env.local, wrap the hash in quotes and escape $ as \$
npm install
npm run db:migrate
npm run dev
```

Demo data is local-only:

```bash
npm run db:seed-demo
```

Never seed production with demo history. On first login the app writes Kenil's default recurring missions only: Internal Medicine, Critical Care, Naam Mantra Jap, and the weekly workout slots.

## Tests

```bash
npm test
```

## Production

Vercel project `planner-2027-app` deploys from `main`. Build runs migrations against `DATABASE_URL_UNPOOLED`.

Kenil must add `OPENROUTER_API_KEY` in Vercel for Commander AI. The rest of the system works without it.

Install the PWA from the browser: Add to Home Screen / Install app. On the Galaxy Tab A8, Fully Kiosk can open the production URL fullscreen.
