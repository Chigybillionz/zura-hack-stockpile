# Stockpile

Stockpile is a voice-first ledger for informal market traders. It records trades, tracks credit, nets repayments, and gives traders an AI coach in supported local languages.

## Hackathon track: AI and Agents

Stockpile is a bookkeeping agent: a trader speaks a sale or asks about their ledger, and AI extracts or answers from their financial records.

## Features

- Voice trade recording and confirmation with a Trade PIN.
- Income, expenses, credit sales, repayments, and financial netting.
- Trader Tag payments, debtor tracking, and reminders.
- AI voice coach and daily/weekly Pulse summaries.
- English, Nigerian Pidgin, Efik, Yoruba, Igbo, and Hausa interfaces.

## Architecture

```mermaid
flowchart LR
  Trader --> Browser[React app]
  Browser -->|voice recording| API[Express API]
  API -->|ElevenLabs Scribe; Gemini audio fallback| Speech[Speech and transcription]
  Speech --> Extract[Gemini transaction extraction]
  Extract --> Confirm[Trade confirmation and PIN]
  Confirm --> Ledger[MongoDB ledger]
  Ledger --> Netting[Financial netting engine]
  Netting --> Pulse[Pulse and AI coach]
  Pulse --> Browser
```

## Tech stack

- Frontend: React 19, Vite, Tailwind CSS, React Router.
- Backend: Node.js 20+, Express 5, Mongoose, MongoDB, Zod, JWT.
- AI and speech: Google Gemini and ElevenLabs Scribe/TTS (ElevenLabs is optional; Gemini handles transcription fallback).
- Deployment configuration: Vercel frontend and Render API.

## Quick start

Requirements: Node.js 20+ and MongoDB for local backend development.

```sh
npm ci
npm --prefix backend ci
npm --prefix frontend ci
```

Copy `backend/.env.example` to `backend/.env`, set the required variables below, then start the app:

```sh
npm run dev
```

Vite uses `http://localhost:5173`; the backend listens on port `5000` by default. The frontend defaults to the deployed API; set `VITE_API_URL=http://localhost:5000/api` in `frontend/.env.local` for local backend work.

## Environment variables

Required by the backend: `MONGO_URI`, `JWT_SECRET`, `GEMINI_API_KEY`. Production also requires `CORS_ORIGINS`. Optional settings (email, ElevenLabs, model tuning, and local port) are documented in [`backend/.env.example`](backend/.env.example). The frontend only reads `VITE_API_URL`; see [`frontend/.env.example`](frontend/.env.example). Never put provider credentials in frontend variables.

## Tests

```sh
npm test
npm run lint
npm run build
```

Backend integration tests use `mongodb-memory-server`; they do not connect to `MONGO_URI`.

## Deployment

- Render API: configure the backend Blueprint from [`render.yaml`](render.yaml); provide `MONGO_URI` and `GEMINI_API_KEY`. Render generates `JWT_SECRET`.
- Vercel frontend: set the project root to `frontend`, install with `npm ci`, build with `npm run build`, and publish `dist`. The current configured frontend URL is [zura-hack-stockpile.vercel.app](https://zura-hack-stockpile.vercel.app); the API default is `https://zura-hack-stockpile.onrender.com/api`.
- See [`docs/VERCEL_DEPLOYMENT.md`](docs/VERCEL_DEPLOYMENT.md) and [`docs/GEMINI_SETUP.md`](docs/GEMINI_SETUP.md).

## AI tools used

- In the product: Google Gemini API and ElevenLabs Scribe/TTS.
- Repository cleanup assistance: OpenAI Codex. The repository does not contain a complete record of other team members' development tools.

## Team

Stockpile, the ZuraHack hackathon project by [Chigozie Jehoshaphat Okorie](https://github.com/Chigybillionz). The repository does not include a complete contributor roster.

## Links

- Repository: [github.com/Chigybillionz/zura-hack-stockpile](https://github.com/Chigybillionz/zura-hack-stockpile)
- Configured frontend: [zura-hack-stockpile.vercel.app](https://zura-hack-stockpile.vercel.app)
