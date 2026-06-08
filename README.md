# Murgh Bot AI

AI-powered poultry health assistant for Pakistani farmers. Supports farmer, doctor, and admin roles with in-app consultations, voice chat, and Gemini-powered diagnostics.

## Tech Stack

- Next.js 16 (App Router)
- TypeScript + Tailwind CSS
- Supabase (Auth, Database)
- Google Gemini (`gemini-2.5-flash`)

## Local Development

```bash
pnpm install
cp .env.example .env
# Fill in your Supabase and Gemini keys in .env
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

## Deploy to Vercel

1. Push this repo to GitHub.
2. Import the project in [Vercel](https://vercel.com/new).
3. Add these environment variables in Vercel project settings:

| Variable | Required |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes |
| `GOOGLE_GENERATIVE_AI_API_KEY` | Yes |
| `AI_MODEL` | Optional (`gemini-2.5-flash`) |
| `SUPABASE_SERVICE_ROLE_KEY` | Optional |

4. Deploy. Vercel auto-detects Next.js — no extra config needed.

## Roles

- **Farmer** — AI chat, doctor consults, voice input
- **Doctor** — Dashboard, requests, chats, settings
- **Admin** — Users, doctors, integrations management
