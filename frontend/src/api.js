// In development, Vite proxies /api → localhost:3001
// In production, VITE_API_URL must be set to the backend's deployed URL (e.g. https://your-app.onrender.com)
const BASE = import.meta.env.VITE_API_URL || '';

export const apiURL = (path) => `${BASE}${path}`;
