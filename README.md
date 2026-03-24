# SAP Order-to-Cash Graph Explorer

A graph-based data modeling and query system for SAP O2C data — built with **Express.js** (backend) + **React + vis-network** (frontend) + **Groq AI** for natural language SQL generation.

---

## 🚀 Deploy to Render (Recommended — Free)

### Step 1 — Push to GitHub

```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/YOUR_USERNAME/sap-o2c.git
git push -u origin main
```

### Step 2 — Deploy Backend on Render

1. Go to [render.com](https://render.com) → **New → Web Service**
2. Connect your GitHub repo
3. Settings:
   - **Root Directory**: `backend`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Runtime**: Node
4. Add environment variables:
   - `GROQ_API_KEY` → your key from [console.groq.com](https://console.groq.com)
   - `FRONTEND_URL` → `*` (update later to your frontend URL)
5. Click **Deploy** and copy the URL (e.g. `https://sap-o2c-backend.onrender.com`)

> ⚠️ The SQLite DB is seeded automatically from the JSONL files in `backend/data/` on first boot (~30s). Watch the Render logs.

### Step 3 — Deploy Frontend on Render (Static Site)

1. Render → **New → Static Site**
2. Connect the same GitHub repo
3. Settings:
   - **Root Directory**: `frontend`
   - **Build Command**: `npm install && npm run build`
   - **Publish Directory**: `dist`
4. Add environment variable:
   - `VITE_API_URL` → your backend URL from Step 2
5. Click **Deploy**

---

## 🔑 Environment Variables

### Backend (`backend/.env`)

| Variable | Required | Description |
|---|---|---|
| `GROQ_API_KEY` | ✅ Yes | From [console.groq.com](https://console.groq.com) (free) |
| `PORT` | No | Defaults to `3001` |
| `FRONTEND_URL` | No | CORS origin. Use `*` for open access |

### Frontend (`frontend/.env`)

| Variable | Required | Description |
|---|---|---|
| `VITE_API_URL` | ✅ In production | Your backend URL, e.g. `https://sap-o2c-backend.onrender.com` |

> In **development**, leave `VITE_API_URL` empty — Vite's dev proxy handles `/api` → `localhost:3001` automatically.

---

## 💻 Local Development

```bash
# Backend
cd backend
cp .env.example .env   # then add your GROQ_API_KEY
npm install
npm start              # http://localhost:3001

# Frontend (new terminal)
cd frontend
npm install
npm run dev            # http://localhost:5173
```

---

## Architecture

```
React Frontend (Vite)
  GraphView (vis-network) + ChatPanel (NL queries)
       │
       │ VITE_API_URL in prod / Vite proxy in dev
       ▼
Express Backend (Node)
  SQLite (auto-seeded from backend/data/ JSONL)
  Groq AI (NL → SQL → natural language answer)
```

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/health` | Status + table list |
| GET | `/api/graph` | Full graph (nodes + edges) |
| GET | `/api/schema` | DB schema + row counts |
| GET | `/api/expand/:nodeId` | Expand a node |
| POST | `/api/query` | NL query → SQL → answer |
