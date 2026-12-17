# Gemini configuration

Stockpile calls Gemini from the backend. Keep `GEMINI_API_KEY` on the server; never prefix it with `VITE_` or add it to the frontend environment.

## Local development

Copy `backend/.env.example` to `backend/.env` and set the required server variables:

```env
MONGO_URI=mongodb://localhost:27017/stockpile_dev
JWT_SECRET=use-a-long-random-secret
GEMINI_API_KEY=your_gemini_api_key
```

Then run the backend from the repository root with `npm run dev:backend`. The startup check lists missing required variable names without showing their values.

The frontend only needs its API URL. Copy `frontend/.env.example` to `frontend/.env.local` and set `VITE_API_URL=http://localhost:5000/api` if the backend is running locally. The deployed API URL is the default when the variable is unset.

## Production

Set `GEMINI_API_KEY`, `MONGO_URI`, and `JWT_SECRET` as server-side environment variables in Render. Set `CORS_ORIGINS` to the exact Vercel site origin and any required local development origins. Set `VITE_API_URL` in Vercel only if the frontend should use a backend other than the default Render API.
