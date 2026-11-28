'use strict';

const express = require('express');
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 3000;
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'sets.json');
const ADMIN_USER = process.env.ADMIN_USER || 'parent';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'changeme';
const OPENAI_API_KEY = process.env.OPENAI_API_KEY || '';
const AI_MODEL = process.env.AI_MODEL || 'gpt-4o';
const SESSION_SECRET = crypto
  .createHash('sha256')
  .update(ADMIN_PASSWORD + '::mihir-quiz-session')
  .digest('hex');

if (ADMIN_PASSWORD === 'changeme') {
  console.warn('[quiz] WARNING: ADMIN_PASSWORD is the default "changeme" — set the ADMIN_PASSWORD environment variable.');
}
if (!OPENAI_API_KEY) {
  console.warn('[quiz] WARNING: OPENAI_API_KEY is not set — photo parsing with AI is disabled until it is set. Manual entry still works.');
}

// ---------- storage ----------
function loadSets() {
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
function saveSets(sets) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(sets, null, 2), 'utf8');
}
let sets = loadSets();

// ---------- auth ----------
function makeToken() {
  const payload = Buffer.from(
    JSON.stringify({ u: ADMIN_USER, exp: Date.now() + 7 * 24 * 3600 * 1000 })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return payload + '.' + sig;
}
function checkToken(token) {
  if (!token || !token.includes('.')) return false;
  const [payload, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return false;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return data.u === ADMIN_USER && data.exp > Date.now();
  } catch {
    return false;
  }
}
function parseCookies(req) {
  const out = {};
  (req.headers.cookie || '').split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx > 0) out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
  });
  return out;
}
function isAdmin(req) {
  return checkToken(parseCookies(req).quiz_session);
}
function requireAdmin(req, res, next) {
  if (!isAdmin(req)) return res.status(401).json({ error: 'Admin login required.' });
  next();
}
function safeEqual(a, b) {
  const ba = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  return ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
}

// ---------- app ----------
const app = express();
app.use(express.json({ limit: '2mb' }));
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/me', (req, res) => {
  res.json({ admin: isAdmin(req), aiEnabled: Boolean(OPENAI_API_KEY) });
});

app.post('/api/login', (req, res) => {
  const { username, password } = req.body || {};
  if (safeEqual(username || '', ADMIN_USER) && safeEqual(password || '', ADMIN_PASSWORD)) {
    res.setHeader(
      'Set-Cookie',
      'quiz_session=' + makeToken() + '; Path=/; HttpOnly; SameSite=Lax; Max-Age=' + 7 * 24 * 3600
    );
    return res.json({ ok: true });
  }
  res.status(401).json({ error: 'Wrong username or password.' });
});

app.post('/api/logout', (req, res) => {
  res.setHeader('Set-Cookie', 'quiz_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0');
  res.json({ ok: true });
});

// ---------- quiz sets ----------
app.get('/api/sets', (req, res) => {
  res.json(sets);
});

function cleanSet(body) {
  const cards = (Array.isArray(body.cards) ? body.cards : [])
    .map((c) => ({
      term: String(c.term || '').trim(),
      definition: String(c.definition || '').trim(),
      section: String(c.section || '').trim(),
      term_en: String(c.term_en || '').trim(),
      definition_en: String(c.definition_en || '').trim(),
    }))
    .filter((c) => c.term && c.definition);
  return {
    title: String(body.title || 'Untitled set').trim() || 'Untitled set',
    subject: String(body.subject || '').trim(),
    cards,
  };
}

app.post('/api/sets', requireAdmin, (req, res) => {
  const clean = cleanSet(req.body || {});
  if (!clean.cards.length) return res.status(400).json({ error: 'A set needs at least one card.' });
  const set = { id: crypto.randomUUID(), createdAt: new Date().toISOString(), ...clean };
  sets.unshift(set);
  saveSets(sets);
  res.json(set);
});

app.put('/api/sets/:id', requireAdmin, (req, res) => {
  const idx = sets.findIndex((s) => s.id === req.params.id);
  if (idx < 0) return res.status(404).json({ error: 'Set not found.' });
  const clean = cleanSet(req.body || {});
  if (!clean.cards.length) return res.status(400).json({ error: 'A set needs at least one card.' });
  sets[idx] = { ...sets[idx], ...clean };
  saveSets(sets);
  res.json(sets[idx]);
});

app.delete('/api/sets/:id', requireAdmin, (req, res) => {
  const idx = sets.findIndex((s) => s.id === req.params.id);
  if (idx < 0) return res.status(404).json({ error: 'Set not found.' });
  sets.splice(idx, 1);
  saveSets(sets);
  res.json({ ok: true });
});

// ---------- text parsing (no AI needed) ----------
// Lines like "Term - definition"; a line ending with ":" starts a new section.
function parseTextLines(text) {
  const cards = [];
  let section = '';
  for (const rawLine of String(text || '').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    if (/^[^–—-]{2,60}:\s*$/.test(line) && !line.includes(' - ')) {
      section = line.replace(/:\s*$/, '').trim();
      continue;
    }
    const m = line.match(/^(.+?)\s+[-–—]\s+(.+)$/);
    if (m) {
      cards.push({ term: m[1].trim(), definition: m[2].trim(), section });
    }
  }
  return cards;
}

app.post('/api/parse-text', requireAdmin, (req, res) => {
  const cards = parseTextLines((req.body || {}).text);
  if (!cards.length)
    return res.status(400).json({ error: 'No "term - definition" lines found. Put one pair per line.' });
  res.json({ cards });
});

// ---------- photo parsing with AI ----------
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 12 * 1024 * 1024, files: 6 },
});

const PARSE_PROMPT = `You are given one or more photos of a student's worksheet or notes page.
Extract every vocabulary term and its definition exactly as written on the page, keeping the original language (usually French) and the original spelling/accents as much as possible.
Pages often group terms under section headings (for example "Vocabulaire Judaïsme :"). Put the heading text (without the trailing colon) in each card's "section" field; use "" when there is no heading.
Ignore handwriting in margins, page furniture, and text showing through from the back of the page.
Also extract any general question-and-answer pairs if the page is written that way (question as "term", answer as "definition").
Also add "term_en" and "definition_en": faithful English translations of each term and definition.
Respond with JSON only, in exactly this shape:
{"title": "a short title for the set, from the page heading if there is one", "cards": [{"term": "...", "definition": "...", "section": "...", "term_en": "...", "definition_en": "..."}]}`;

app.post('/api/parse', requireAdmin, upload.array('photos', 6), async (req, res) => {
  if (!OPENAI_API_KEY)
    return res.status(400).json({
      error: 'AI parsing is not configured: set the OPENAI_API_KEY environment variable on the server, or use manual/paste entry instead.',
    });
  if (!req.files || !req.files.length)
    return res.status(400).json({ error: 'No photos received.' });

  const content = [{ type: 'text', text: PARSE_PROMPT }];
  for (const f of req.files) {
    const mime = f.mimetype && f.mimetype.startsWith('image/') ? f.mimetype : 'image/jpeg';
    content.push({
      type: 'image_url',
      image_url: { url: 'data:' + mime + ';base64,' + f.buffer.toString('base64'), detail: 'high' },
    });
  }

  try {
    const resp = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + OPENAI_API_KEY,
      },
      body: JSON.stringify({
        model: AI_MODEL,
        temperature: 0.1,
        response_format: { type: 'json_object' },
        messages: [{ role: 'user', content }],
      }),
    });
    if (!resp.ok) {
      const detail = await resp.text();
      console.error('[quiz] OpenAI error', resp.status, detail.slice(0, 500));
      return res.status(502).json({ error: 'The AI service returned an error (' + resp.status + '). Check the API key and model, then try again.' });
    }
    const data = await resp.json();
    const text = data.choices && data.choices[0] && data.choices[0].message.content;
    const parsed = JSON.parse(text);
    const cards = (Array.isArray(parsed.cards) ? parsed.cards : [])
      .map((c) => ({
        term: String(c.term || '').trim(),
        definition: String(c.definition || '').trim(),
        section: String(c.section || '').trim(),
        term_en: String(c.term_en || '').trim(),
        definition_en: String(c.definition_en || '').trim(),
      }))
      .filter((c) => c.term && c.definition);
    if (!cards.length)
      return res.status(422).json({ error: 'The AI could not find any term/definition pairs in those photos. Try clearer photos or paste the text instead.' });
    res.json({ title: String(parsed.title || '').trim(), cards });
  } catch (err) {
    console.error('[quiz] parse failed', err);
    res.status(502).json({ error: 'Photo parsing failed. Please try again.' });
  }
});

// ---------- French proofreading + translation pass ----------
async function openAiJson(content) {
  const resp = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + OPENAI_API_KEY,
    },
    body: JSON.stringify({
      model: AI_MODEL,
      temperature: 0.1,
      response_format: { type: 'json_object' },
      messages: [{ role: 'user', content }],
    }),
  });
  if (!resp.ok) {
    const detail = await resp.text();
    console.error('[quiz] OpenAI error', resp.status, detail.slice(0, 500));
    const err = new Error('The AI service returned an error (' + resp.status + '). Check the API key and model, then try again.');
    err.status = 502;
    throw err;
  }
  const data = await resp.json();
  return JSON.parse(data.choices[0].message.content);
}

const CHECK_PROMPT = `You are a French teacher proofreading vocabulary cards written by a Grade 8 French-immersion student.
For each card, in the same order:
1. Correct ONLY clear errors in the French "term", "definition" and "section": spelling, accents, capitalization, punctuation, and obvious grammar mistakes. Keep the student's own wording and meaning — do not rewrite, shorten, expand, or complete sentences, and do not change text that is already correct.
2. Add "term_en" and "definition_en": faithful English translations of the corrected term and definition.
3. Set "changed" to true if you corrected any French in that card, otherwise false.
Respond with JSON only, in exactly this shape:
{"cards": [{"term": "...", "definition": "...", "section": "...", "term_en": "...", "definition_en": "...", "changed": true}]}`;

app.post('/api/check-french', requireAdmin, async (req, res) => {
  if (!OPENAI_API_KEY)
    return res.status(400).json({ error: 'AI is not configured: set the OPENAI_API_KEY environment variable on the server.' });
  const input = (Array.isArray((req.body || {}).cards) ? req.body.cards : [])
    .map((c) => ({
      term: String(c.term || '').trim(),
      definition: String(c.definition || '').trim(),
      section: String(c.section || '').trim(),
    }))
    .filter((c) => c.term && c.definition);
  if (!input.length) return res.status(400).json({ error: 'No cards to check.' });
  try {
    const parsed = await openAiJson(CHECK_PROMPT + '\n\nCards (JSON):\n' + JSON.stringify(input));
    const out = Array.isArray(parsed.cards) ? parsed.cards : [];
    if (out.length !== input.length)
      return res.status(502).json({ error: 'The AI returned an unexpected result. Nothing was changed.' });
    res.json({
      cards: out.map((c, i) => ({
        term: String(c.term || input[i].term),
        definition: String(c.definition || input[i].definition),
        section: String(c.section || input[i].section),
        term_en: String(c.term_en || '').trim(),
        definition_en: String(c.definition_en || '').trim(),
        changed: Boolean(c.changed),
      })),
    });
  } catch (err) {
    console.error('[quiz] check-french failed', err);
    res.status(err.status || 502).json({ error: err.message || 'French check failed. Please try again.' });
  }
});

// Single-card translation, used by the Translate button in practice (open,
// like practice itself; it only ever translates card text).
app.post('/api/translate', async (req, res) => {
  if (!OPENAI_API_KEY)
    return res.status(400).json({ error: 'AI is not configured: set the OPENAI_API_KEY environment variable on the server.' });
  const term = String((req.body || {}).term || '').trim();
  const definition = String((req.body || {}).definition || '').trim();
  if (!term && !definition) return res.status(400).json({ error: 'Nothing to translate.' });
  try {
    const parsed = await openAiJson(
      'Translate this French vocabulary card into English. Respond with JSON only, in exactly this shape: {"term_en": "...", "definition_en": "..."}\n\n' +
        JSON.stringify({ term, definition })
    );
    res.json({
      term_en: String(parsed.term_en || '').trim(),
      definition_en: String(parsed.definition_en || '').trim(),
    });
  } catch (err) {
    console.error('[quiz] translate failed', err);
    res.status(err.status || 502).json({ error: err.message || 'Translation failed. Please try again.' });
  }
});

app.listen(PORT, () => {
  console.log('[quiz] Listening on http://localhost:' + PORT + ' — ' + sets.length + ' set(s) loaded.');
});
