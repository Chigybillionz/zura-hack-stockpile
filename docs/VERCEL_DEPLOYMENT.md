# Deploy the frontend to Vercel

Create a Vercel project from the GitHub repository and use these settings:

- Framework: Vite
- Root directory: `frontend`
- Install command: `npm ci`
- Build command: `npm run build`
- Output directory: `dist`

The frontend defaults to `https://zura-hack-stockpile.onrender.com/api`. Set `VITE_API_URL` only when the API uses a different base URL; the value may include or omit the `/api` suffix.

Do not add Gemini or ElevenLabs credentials to Vercel. `VITE_` variables are bundled into public browser assets. Configure `MONGO_URI`, `JWT_SECRET`, `GEMINI_API_KEY`, and `CORS_ORIGINS` on the Render backend. `CORS_ORIGINS` must include the exact Vercel site origin.

Render's service configuration is in [`../render.yaml`](../render.yaml). See [`GEMINI_SETUP.md`](GEMINI_SETUP.md) for AI configuration.
