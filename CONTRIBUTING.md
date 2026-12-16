# Contributing

## Run locally

Use Node.js 20 or newer. Install dependencies from the repository root and both packages:

```sh
npm ci
npm --prefix backend ci
npm --prefix frontend ci
```

Copy `backend/.env.example` to `backend/.env` and fill the required backend values. Start both apps with `npm run dev`; or use `npm run dev:backend` and `npm run dev:frontend` separately.

Run checks from the root with `npm run lint`, `npm test`, and `npm run build`. Backend tests use a temporary in-memory MongoDB and do not use `MONGO_URI`.

## Changes

- Create a focused branch such as `fix/login-rate-limit` or `refactor/api-client`.
- Use small conventional commits: `fix:`, `refactor:`, `test:`, `docs:`, `chore:`, or `style:`.
- Preserve existing API response shapes, database fields and collection names, and user-visible flows unless the change explicitly requests otherwise.
- Never commit credentials or run tests against a production database.
