# Stockpile

A modern, high-fidelity financial intelligence, voice-first bookkeeping, and credit-ledger platform tailored for informal merchants, market traders, and micro-enterprises.

Built for the **ZuraHack Hackathon**: AI-powered solutions to solve real local problems for informal merchants and micro-enterprises.

---

## 🎯 Hackathon Track

**AI and Agents** — assistants, automations and tools that use AI to save people real time. Think study buddies, bookkeeping agents, voice assistants in local languages.

Stockpile fits this track as a **bookkeeping agent with a voice assistant in local languages**: the merchant speaks a trade in Pidgin, Efik, Yoruba, Igbo or Hausa, and the AI logs the sale, nets repayments and keeps the books. The merchant does not type anything, so the bookkeeping saves real time.

---

## 📱 Overview

**Stockpile** bridges informal African market commerce into the formal financial ecosystem. Traditional accounting apps fail in open-air markets because traders cannot type while measuring goods or haggling. Stockpile solves this with hands-free **AI voice trade logging** (via Google Gemini), an **audited financial netting engine**, and a **credit ledger** that records money in, money out and credit sales, so the merchant always has clean books to show a lender.

---

## ✨ Key Features

- **🎙️ Voice-First Trade Recording** - Speak trades in plain English, Nigerian Pidgin, Efik, Yoruba, Igbo, or Hausa; Gemini AI extracts amounts, categories, and credit terms within seconds.
- **🤖 Voice AI Business Coach ("Ask Your Ledger")** - Tap the mic and ask *"Who owe me money pass?"* or *"How much I gain this week?"* to query live MongoDB sales, debtors, and inventory in English, Pidgin, or Efik.
- **⚖️ Audited Financial Netting Engine** - Prevents false revenue inflation by netting debt repayments against cash outflow rather than treating recovery as new sales profit.
- **📒 Debt & Credit Ledger** - Automated payment reminders, debtor profiling, and credit recovery netting.
- **🔐 Enterprise-Grade Security** - Trade PIN authorization, JWT session tokens, and strict GDPR/NDPR data portability and deletion controls.

---

## 🏗️ Project Structure

```text
zura-hack-stockpile/
├── backend/                           # Node.js + Express REST API
│   ├── src/
│   │   ├── controllers/               # Auth, Transactions, Debtors, AI, Savings
│   │   ├── middleware/                # JWT authentication and request validation
│   │   ├── models/                    # Mongoose schemas (User, Transaction, Debtor)
│   │   ├── routes/                    # API endpoints (/api/transactions, /api/debtors, etc.)
│   │   └── utils/                     # Audited financial engine calculation utilities
│   ├── package.json                   # Backend dependencies & Node engine definition
│   └── .env.example                   # Environment variable template
│
├── frontend/                          # React 19 + Vite + TailwindCSS application
│   ├── src/
│   │   ├── components/                # Dashboard, Credit Ledger, Pulse, Transactions
│   │   ├── services/                  # API client services (Transactions, Debtors, Auth)
│   │   ├── i18n/                      # Multilingual translations (English, Pidgin, Efik, Yoruba, Igbo, Hausa)
│   │   └── App.jsx                    # Core routing and financial state management
│   ├── package.json                   # Frontend dependencies
│   └── vite.config.js                 # Vite build tooling
│
├── render.yaml                        # Infrastructure-as-Code Blueprint for Render cloud hosting
├── README.md                          # Project documentation
└── .gitignore                         # Git exclusion rules
```

---

## 🛠️ Tech Stack

### Web & API
- **Frontend:** React `^19.0.0`, Vite, TailwindCSS, Lucide React, React Router DOM
- **Backend:** Node.js `>=18.0.0`, Express `^5.0.0`, MongoDB, Mongoose, JWT, Bcrypt
- **Voice AI:** ElevenLabs Scribe (speech-to-text) with Google Gemini audio analysis and fallback

---

## 🚀 Local Development Setup

### Quick Start (from the repository root)

Stockpile is a monorepo with separate `backend/` and `frontend/` packages. The root `package.json` gives you convenience scripts so you can run everything from the top level:

```bash
npm run setup          # install root, backend and frontend dependencies
npm run dev            # run backend + frontend together
```

You still need to create the `.env` files described below before the backend will connect to MongoDB and Gemini. To run a single side only: `npm run dev:backend` or `npm run dev:frontend`.

> ⚠️ Do not run `npm install` / `npm run dev` inside `dechack/` without the root `package.json` — it has no scripts of its own, and npm may resolve a `package.json` in a parent folder instead.

### 1. Clone the Repository
```bash
git clone https://github.com/Chigybillionz/zura-hack-stockpile.git
cd zura-hack-stockpile
```

### 2. Backend Setup
```bash
cd backend
npm install
```
Create a `.env` file in `backend/`:
```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret_key
GEMINI_API_KEY=your_gemini_api_key
# Optional but recommended: without it, voice recordings go to Gemini as raw
# audio (slower, quota-heavy) instead of being transcribed first.
ELEVENLABS_API_KEY=your_elevenlabs_api_key
```
Start backend:
```bash
npm run dev
```

### 3. Frontend Setup
```bash
cd ../frontend
npm install
```
Create a `.env.local` file in `frontend/`:
```env
VITE_API_URL=http://localhost:5000/api
VITE_GEMINI_API_KEY=your_gemini_api_key
VITE_APP_NAME=Stockpile
```
Start frontend:
```bash
npm run dev
```

---

## ☁️ Hosting Backend on Render

You can host the Node.js backend on **[Render](https://render.com)** using either the automated Blueprint or manual web service setup.

### Option A: Manual Web Service Setup (Step-by-Step)

1. **Sign in to Render**:
   - Go to [dashboard.render.com](https://dashboard.render.com/) and sign in with your GitHub account.

2. **Create New Web Service**:
   - Click **New +** ➔ **Web Service**.
   - Connect your repository: `https://github.com/Chigybillionz/zura-hack-stockpile`.

3. **Configure Settings**:
   - **Name:** `stockpile-backend` (or your preferred name)
   - **Region:** Frankfurt (EU Central) or Oregon (US West)
   - **Branch:** `main`
   - **Root Directory:** `backend` *(⚠️ Important: must be set to `backend`)*
   - **Runtime:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance Type:** `Free`

4. **Add Environment Variables**:
   Under the **Environment Variables** section, add:
   | Key | Value | Notes |
   | --- | --- | --- |
   | `NODE_ENV` | `production` | Production mode |
   | `MONGO_URI` | `mongodb+srv://...` | Your MongoDB Atlas connection string |
   | `JWT_SECRET` | *(Random 32-char string)* | e.g. `c83f98a12e84...` |
   | `GEMINI_API_KEY` | *(Your Gemini API key)* | For voice transcription & AI insights |

5. **Configure Health Check Path**:
   - Click **Advanced** settings.
   - Set **Health Check Path** to: `/health` (Stockpile has a built-in health endpoint).

6. **Deploy**:
   - Click **Create Web Service**.
   - Render will build and deploy your service. Once live, you will get a public URL like:
     `https://zura-hack-stockpile.onrender.com`

7. **Connect Frontend to Render Backend**:
   - In your frontend deployment (e.g. Vercel) or local `.env.local`, set:
     ```env
     VITE_API_URL=https://zura-hack-stockpile.onrender.com/api
     ```

---

### Option B: Blueprint Deployment (`render.yaml`)

This repository contains a ready-to-use `render.yaml` file:
1. In your Render Dashboard, click **New +** ➔ **Blueprint**.
2. Select your `Chigybillionz/zura-hack-stockpile` repository.
3. Render automatically reads `render.yaml`, configures the `backend` root directory, build/start commands, and health checks.
4. Input your `MONGO_URI`, `GEMINI_API_KEY` and (optionally) `ELEVENLABS_API_KEY` when prompted and click **Apply**.

---

---

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🔗 Links

- **GitHub Repository:** [https://github.com/Chigybillionz/zura-hack-stockpile.git](https://github.com/Chigybillionz/zura-hack-stockpile.git)
- **Author:** [Chigybillionz](https://github.com/Chigybillionz)

---

**Last Updated:** December 2026 • **Version:** 1.0.0
