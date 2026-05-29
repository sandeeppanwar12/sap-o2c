# SAP Order-to-Cash Graph Explorer

A graph-based data modeling and query system for SAP O2C data — built with **Express.js** (backend) + **React + vis-network** (frontend) + **Groq AI** for natural language SQL generation.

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
