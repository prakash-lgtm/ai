# Contributing to Quantum AI

Thank you for contributing to **Quantum AI**.

## Local Setup

1. Copy `.env.example` to `.env.local` and set a strong `JWT_SECRET`.
2. Run `npm install`, `npx prisma generate`, and `npx prisma db push`.
3. Never commit `.env*`, `dev.db`, API keys, or database credentials.

## Verification Before Opening a PR

Run all checks locally:

```bash
npm run lint
npm test
npm run build
```

All PRs should keep TypeScript strictness intact, avoid introducing hardcoded secrets or unauthenticated admin routes, and include unit tests for backend helpers when appropriate.
