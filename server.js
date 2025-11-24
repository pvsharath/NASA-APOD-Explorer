const express = require('express');
const axios = require('axios');
const LRU = require('lru-cache');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

const NASA_API_KEY = process.env.NASA_API_KEY || 'DEMO_KEY';
const NASA_BASE = 'https://api.nasa.gov/planetary/apod';

const cache = new LRU({ max: 500, ttl: 1000 * 60 * 60 });

app.use(express.json());
app.use(express.static('public'));

function cacheKeyFor(url, params) {
  const qs = new URLSearchParams(params).toString();
  return `${url}?${qs}`;
}

async function fetchFromNasa(params) {
  const key = cacheKeyFor(NASA_BASE, params);
  const cached = cache.get(key);
  if (cached) return cached;

  const resp = await axios.get(NASA_BASE, { params });
  cache.set(key, resp.data);
  return resp.data;
}

app.get('/api/apod/today', async (req, res) => {
  try {
    const data = await fetchFromNasa({ api_key: NASA_API_KEY });
    res.json(data);
  } catch (err) {
    console.error(err.message || err);
    res.status(502).json({ error: 'Failed to fetch from NASA' });
  }
});

app.get('/api/apod', async (req, res) => {
  const { date } = req.query;
  if (!date) return res.status(400).json({ error: 'date query required (YYYY-MM-DD)' });
  try {
    const data = await fetchFromNasa({ date, api_key: NASA_API_KEY });
    res.json(data);
  } catch (err) {
    console.error(err.message || err);
    res.status(502).json({ error: 'Failed to fetch from NASA' });
  }
});

app.get('/api/apod/recent', async (req, res) => {
  const count = Math.min(30, Number(req.query.count || 10));
  if (!count || count < 1) return res.status(400).json({ error: 'count must be >=1' });

  const end = new Date();
  const start = new Date(end);
  start.setDate(end.getDate() - (count - 1));

  const params = {
    api_key: NASA_API_KEY,
    start_date: start.toISOString().slice(0, 10),
    end_date: end.toISOString().slice(0, 10)
  };

  try {
    const key = cacheKeyFor(NASA_BASE, params);
    const cached = cache.get(key);
    if (cached) return res.json(cached);

    const resp = await axios.get(NASA_BASE, { params });
    cache.set(key, resp.data);
    res.json(resp.data);
  } catch (err) {
    console.error(err.message || err);
    res.status(502).json({ error: 'Failed to fetch from NASA' });
  }
});

app.get('/health', (req, res) => res.json({ status: 'ok' }));

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
