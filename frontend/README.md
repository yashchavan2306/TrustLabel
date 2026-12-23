# Food Intelligence Platform — Frontend

React (JavaScript ES6+) + Vite + Tailwind CSS + shadcn/ui web client for the Food Intelligence Platform.

## Local Development

```bash
cd frontend
cp .env.example .env
npm ci
npm run dev
```

## Scripts

- `npm run dev` — Start Vite development server
- `npm run lint` — Run ESLint across `src/`
- `npm test` — Run Vitest + React Testing Library suite (`vitest run`)
- `npm run build` — Build production static bundle in `dist/`

## Environment Variables (`VITE_*` Only)

Configure in `frontend/.env` locally or in Vercel Project Settings -> Environment Variables. Never expose private keys (`SUPABASE_SERVICE_ROLE_KEY`, database URLs, or LLM secrets) with a `VITE_` prefix.

| Variable                 | Description                                                                             | Example / Default              |
| ------------------------ | --------------------------------------------------------------------------------------- | ------------------------------ |
| `VITE_API_BASE_URL`      | Public base URL of the backend API (`/api/v1`)                                          | `http://localhost:8000/api/v1` |
| `VITE_USE_MOCKS`         | Set `"true"` to serve contract mock fixtures without a backend; `"false"` in production | `true` (dev) / `false` (prod)  |
| `VITE_SUPABASE_URL`      | Public Supabase project URL                                                             | Your Supabase project URL      |
| `VITE_SUPABASE_ANON_KEY` | Public Supabase anon/publishable key (never a service role key)                         | Your Supabase anon key         |

## Vercel Deployment

1. Import the repository in Vercel and set **Root Directory** to `frontend`.
2. Framework Preset: **Vite** (Build Command: `npm run build`, Output Directory: `dist`).
3. [vercel.json](vercel.json) configures SPA catch-all rewrites (`/(.*) -> /index.html`) so deep links like `/product/8901234567890/analysis`, `/scanner`, and `/admin` work on refresh.
4. Set `VITE_API_BASE_URL`, `VITE_USE_MOCKS=false`, `VITE_SUPABASE_URL`, and `VITE_SUPABASE_ANON_KEY` in Vercel Environment Variables.
