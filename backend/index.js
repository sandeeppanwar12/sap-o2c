const express = require('express');
const cors = require('cors');
const path = require('path');

// Load .env
try { require('dotenv').config(); } catch {}

const { initDB } = require('./db/database');
const apiRoutes = require('./routes/api');
const { GROQ_MODEL } = require('./utils/groq');

const app = express();

// Allow frontend origin via env var, or allow all in development
const allowedOrigin = process.env.FRONTEND_URL || '*';
app.use(cors({
  origin: allowedOrigin,
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type'],
}));

app.use(express.json());

// Mount all API routes
app.use('/api', apiRoutes);

// Start
const PORT = process.env.PORT || 3001;
initDB();
app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n🚀 SAP O2C Backend running on port ${PORT}`);
  console.log(`   LLM : Groq (${GROQ_MODEL})`);
  console.log(`   GET  /api/health`);
  console.log(`   GET  /api/graph`);
  console.log(`   GET  /api/schema`);
  console.log(`   POST /api/query`);
  console.log(`   GET  /api/expand/:nodeId\n`);
});
