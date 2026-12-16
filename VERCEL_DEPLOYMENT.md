# Deploy the Stockpile frontend to Vercel

## Vercel project settings

- Framework preset: Vite
- Root directory: `frontend`
- Build command: `npm run build`
- Output directory: `dist`
- Install command: `npm ci`

The frontend defaults to `https://zura-hack-stockpile.onrender.com/api`. Set `VITE_API_URL` only when the backend uses a different API base URL. Include the `/api` suffix; the frontend normalizes it if omitted.

Do not configure Gemini credentials in Vercel or in any `VITE_` variable. Vite embeds `VITE_` values in public browser assets. Configure `GEMINI_API_KEY`, `MONGO_URI`, and `JWT_SECRET` as server-side environment variables in Render. Configure Render's `CORS_ORIGINS` with the exact deployed Vercel origin and any local development origins.

The backend's Render service configuration is in [`render.yaml`](render.yaml).
