# Quantum AI

A full-stack multi-provider AI chat workspace built with **Next.js 16**, **React 19**, **TypeScript**, **Vercel AI SDK**, **assistant-ui**, and **Prisma (SQLite)**.

---

## Architecture & Features

- **Multi-Provider Streaming Chat (`/api/chat`):** Unified chat runtime supporting **Groq** (`llama-3.3-70b-versatile`), **Fireworks** (`llama-v3p3-70b-instruct`), **Google Gemini** (`gemini-1.5-flash-latest`), local **Ollama** models, and **Clipdrop** text-to-image generation.
- **Persistent Threads & History (`/api/threads`, `/history`):** Authenticated users automatically persist conversation threads and turn history in SQLite via Prisma (`User`, `Thread`, `Message` models), scoped strictly to the owning `userId`.
- **Authentication & OTP Flow (`/api/auth/*`):**
  - Email/password registration and login using `bcryptjs` and `jose` HS256 JWT `httpOnly` cookies.
  - Email OTP authentication powered by `crypto.randomInt` and **Resend** (`RESEND_API_KEY`).
- **Role-Protected Admin Console (`/admin`):** Displays conversation, message, user, and provider metrics from Prisma for authenticated admin accounts (`ADMIN_EMAILS`).

---

## Tech Stack

- **Frontend:** Next.js 16 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS v4, `@assistant-ui/react`, Framer Motion, Lucide Icons
- **AI Orchestration:** Vercel AI SDK (`ai`), `@ai-sdk/groq`, `@ai-sdk/google`, `@ai-sdk/fireworks`, `ollama-ai-provider-v2`
- **Database & Auth:** Prisma 7 (`@prisma/adapter-better-sqlite3` + SQLite), `jose`, `bcryptjs`, `resend`
- **Tooling & Quality:** Biome (`npm run lint`), Node.js `node:test`, GitHub Actions CI

---

## Getting Started

### Prerequisites

- **Node.js 22+ or 24+**
- API keys for at least one provider (e.g., `GROQ_API_KEY`, `GOOGLE_GENERATIVE_AI_API_KEY`, or a local Ollama server)

### Installation

1. Install dependencies:
   ```bash
   npm install
   ```

2. Create `.env.local` from `.env.example` and configure your secrets:
   ```bash
   cp .env.example .env.local
   ```
   Set at minimum `JWT_SECRET` (16+ random characters) and the AI provider key(s) you use.

3. Push the Prisma schema to local SQLite (`dev.db`) and generate the Prisma client:
   ```bash
   npx prisma generate
   npx prisma db push
   ```

4. Run the development server:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

---

## Scripts

| Script | Purpose |
| :--- | :--- |
| `npm run dev` | Start Next.js development server |
| `npm run build` | Generate Prisma client and build production bundle |
| `npm run start` | Start production server |
| `npm run lint` | Run Biome linting and formatting checks |
| `npm test` | Run unit tests (`node --test tests/*.test.ts`) |

---

## Contributing & License

- Contributions are welcome—see [CONTRIBUTING.md](CONTRIBUTING.md).
- Licensed under the [MIT License](LICENSE).
