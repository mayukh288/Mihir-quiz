'use strict';

/* Mihir's Quiz Practice — static (GitHub Pages) edition.
   Everything runs in the browser: sets live in localStorage on this device,
   the admin passcode is a device lock, and photo parsing calls OpenAI
   directly with a key stored only in this browser. */

const LS_SETS = 'mq_sets_v1';
const LS_KEY = 'mq_openai_key';
const LS_PASS = 'mq_pass_hash';
const AI_MODEL = 'gpt-4o';

const main = document.getElementById('main');
const adminBtn = document.getElementById('adminBtn');
let isAdmin = false;
let sets = loadSets();

function loadSets() {
  try {
    const raw = localStorage.getItem(LS_SETS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch { /* fall through to seed */ }
  const seed = JSON.parse(JSON.stringify(window.SEED_SETS || []));
  localStorage.setItem(LS_SETS, JSON.stringify(seed));
  return seed;
}
function saveSets() {
  localStorage.setItem(LS_SETS, JSON.stringify(sets));
}
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}
function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function norm(s) {
  return String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}
function uid() {
  return 'set-' + Date.now().toString(36) + '-' + Math.floor(Math.random() * 1e6).toString(36);
}

// ---------------- home ----------------
function renderHome() {
  adminBtn.textContent = isAdmin ? 'Log out (admin)' : 'Admin';
  let html = '<h1>Quiz sets</h1>';
  if (!sets.length) html += '<p class="muted">No sets yet on this device. An admin can add the first one below.</p>';
  html += '<div class="set-grid">';
  for (const s of sets) {
    html +=
      '<div class="set-card" data-open="' + s.id + '">' +
      '<h3>' + esc(s.title) + '</h3>' +
      (s.subject ? '<div class="muted">' + esc(s.subject) + '</div>' : '') +
      '<div class="count">' + s.cards.length + ' cards</div></div>';
  }
  html += '</div>';
  if (isAdmin) html += renderAdminPanel();
  main.innerHTML = html;
  main.querySelectorAll('[data-open]').forEach((el) =>
    el.addEventListener('click', () => renderSetMenu(el.dataset.open))
  );
  if (isAdmin) wireAdminPanel();
}

function renderAdminPanel() {
  const hasKey = Boolean(localStorage.getItem(LS_KEY));
  return (
    '<div class="panel"><h2>Add a new set (admin)</h2>' +
    '<div class="row">' +
    '<button class="btn btn-primary" id="addPhotosBtn">📷 From photos (AI)</button>' +
    '<button class="btn" id="addPasteBtn">📋 Paste text</button>' +
    '<button class="btn" id="addManualBtn">✏️ Type cards manually</button>' +
    '</div>' +
    (hasKey ? '' : '<p class="muted">Photo parsing needs an OpenAI API key — you can add one in the “From photos” panel. It stays in this browser only. Paste and manual entry work without it.</p>') +
    '<h2>Backup</h2><p class="muted">Sets live in this browser. Export a backup file, or move sets to another device:</p>' +
    '<div class="row"><button class="btn" id="exportBtn">⬇️ Export sets (JSON)</button>' +
    '<label class="btn" style="margin:0">⬆️ Import sets<input type="file" id="importFile" accept="application/json" hidden></label></div>' +
    '<div id="adminWork"></div></div>'
  );
}

function wireAdminPanel() {
  const work = document.getElementById('adminWork');
  document.getElementById('exportBtn').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(sets, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'quiz-sets.json';
    a.click();
    URL.revokeObjectURL(a.href);
  });
  document.getElementById('importFile').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const imported = JSON.parse(await file.text());
      if (!Array.isArray(imported)) throw new Error('bad file');
      if (!confirm('Replace the ' + sets.length + ' set(s) on this device with the ' + imported.length + ' set(s) in the file?')) return;
      sets = imported;
      saveSets();
      renderHome();
    } catch {
      alert('That file could not be read as a sets backup.');
    }
  });
  document.getElementById('addPhotosBtn').addEventListener('click', () => {
    const hasKey = Boolean(localStorage.getItem(LS_KEY));
    work.innerHTML =
      '<h2>Photos → quiz set</h2>' +
      '<label>OpenAI API key (kept in this browser only) <input type="password" id="aiKey" placeholder="' + (hasKey ? '•••••••• (saved)' : 'sk-…') + '"></label>' +
      '<label>Set title (optional — the AI suggests one) <input type="text" id="photoTitle"></label>' +
      '<label>Subject (optional) <input type="text" id="photoSubject" placeholder="e.g. Sciences humaines 8"></label>' +
      '<label>Photos of the worksheet (up to 6) <input type="file" id="photoFiles" accept="image/*" multiple></label>' +
      '<div class="row"><button class="btn btn-primary" id="parseBtn">Parse photos with AI</button></div>' +
      '<p id="parseMsg" class="muted"></p><div id="reviewArea"></div>';
    document.getElementById('parseBtn').addEventListener('click', async () => {
      const msg = document.getElementById('parseMsg');
      const keyInput = document.getElementById('aiKey').value.trim();
      if (keyInput) localStorage.setItem(LS_KEY, keyInput);
      const key = localStorage.getItem(LS_KEY);
      if (!key) { msg.textContent = 'Add your OpenAI API key first.'; return; }
      const files = document.getElementById('photoFiles').files;
      if (!files.length) { msg.textContent = 'Choose at least one photo first.'; return; }
      msg.textContent = 'Reading the photos with AI… this can take a few seconds.';
      try {
        const result = await parsePhotosWithAI(key, files);
        const titleInput = document.getElementById('photoTitle');
        if (!titleInput.value && result.title) titleInput.value = result.title;
        msg.textContent = 'Found ' + result.cards.length + ' cards. Check and fix anything, then save.';
        renderReview(document.getElementById('reviewArea'), result.cards, (cards) => {
          const set = {
            id: uid(),
            createdAt: new Date().toISOString(),
            title: titleInput.value || result.title || 'Untitled set',
            subject: document.getElementById('photoSubject').value.trim(),
            cards,
          };
          sets.unshift(set);
          saveSets();
          renderSetMenu(set.id);
        });
      } catch (err) {
        msg.textContent = err.message;
      }
    });
  });
  document.getElementById('addPasteBtn').addEventListener('click', () => {
    work.innerHTML =
      '<h2>Paste text → quiz set</h2>' +
      '<label>Set title <input type="text" id="pasteTitle"></label>' +
      '<label>Subject (optional) <input type="text" id="pasteSubject"></label>' +
      '<label>One pair per line, as “term - definition”. A line ending with “:” starts a new section.' +
      '<textarea id="pasteText" placeholder="Sabbat - le jour de repos pour les juifs"></textarea></label>' +
      '<div class="row"><button class="btn btn-primary" id="pasteParseBtn">Read the text</button></div>' +
      '<p id="pasteMsg" class="muted"></p><div id="reviewArea"></div>';
    document.getElementById('pasteParseBtn').addEventListener('click', () => {
      const msg = document.getElementById('pasteMsg');
      const cards = parseTextLines(document.getElementById('pasteText').value);
      if (!cards.length) { msg.textContent = 'No “term - definition” lines found. Put one pair per line.'; return; }
      msg.textContent = 'Found ' + cards.length + ' cards. Check and fix anything, then save.';
      renderReview(document.getElementById('reviewArea'), cards, (clean) => {
        const set = {
          id: uid(),
          createdAt: new Date().toISOString(),
          title: document.getElementById('pasteTitle').value.trim() || 'Untitled set',
          subject: document.getElementById('pasteSubject').value.trim(),
          cards: clean,
        };
        sets.unshift(set);
        saveSets();
        renderSetMenu(set.id);
      });
    });
  });
  document.getElementById('addManualBtn').addEventListener('click', () => {
    work.innerHTML =
      '<h2>Type cards manually</h2>' +
      '<label>Set title <input type="text" id="manualTitle"></label>' +
      '<label>Subject (optional) <input type="text" id="manualSubject"></label>' +
      '<div id="reviewArea"></div>';
    renderReview(document.getElementById('reviewArea'), [{ term: '', definition: '', section: '' }], (cards) => {
      const set = {
        id: uid(),
        createdAt: new Date().toISOString(),
        title: document.getElementById('manualTitle').value.trim() || 'Untitled set',
        subject: document.getElementById('manualSubject').value.trim(),
        cards,
      };
      sets.unshift(set);
      saveSets();
      renderSetMenu(set.id);
    });
  });
}

// ---------------- parsing ----------------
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
    if (m) cards.push({ term: m[1].trim(), definition: m[2].trim(), section });
  }
  return cards;
}

const PARSE_PROMPT = `You are given one or more photos of a student's worksheet or notes page.
Extract every vocabulary term and its definition exactly as written on the page, keeping the original language (usually French) and the original spelling/accents as much as possible.
Pages often group terms under section headings (for example "Vocabulaire Judaïsme :"). Put the heading text (without the trailing colon) in each card's "section" field; use "" when there is no heading.
Ignore handwriting in margins, page furniture, and text showing through from the back of the page.
Also extract any general question-and-answer pairs if the page is written that way (question as "term", answer as "definition").
Respond with JSON only, in exactly this shape:
{"title": "a short title for the set, from the page heading if there is one", "cards": [{"term": "...", "definition": "...", "section": "..."}]}`;

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}

async function parsePhotosWithAI(key, files) {
  const content = [{ type: 'text', text: PARSE_PROMPT }];
  for (const f of Array.from(files).slice(0, 6)) {
    content.push({ type: 'image_url', image_url: { url: await fileToDataUrl(f), detail: 'high' } });
  }
  const resp = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
    body: JSON.stringify({
      model: AI_MODEL,
      temperature: 0.1,
      response_format: { type: 'json_object' },
      messages: [{ role: 'user', content }],
    }),
  });
  if (!resp.ok) throw new Error('The AI service returned an error (' + resp.status + '). Check the API key, then try again.');
  const data = await resp.json();
  const parsed = JSON.parse(data.choices[0].message.content);
  const cards = (Array.isArray(parsed.cards) ? parsed.cards : [])
    .map((c) => ({
      term: String(c.term || '').trim(),
      definition: String(c.definition || '').trim(),
      section: String(c.section || '').trim(),
    }))
    .filter((c) => c.term && c.definition);
  if (!cards.length) throw new Error('The AI could not find any term/definition pairs in those photos. Try clearer photos or paste the text instead.');
  return { title: String(parsed.title || '').trim(), cards };
}

// ---------------- review table ----------------
function renderReview(area, cards, onSave) {
  let rows = cards.slice();
  function draw() {
    area.innerHTML =
      '<table class="cards"><thead><tr><th>Term</th><th>Definition</th><th>Section</th><th></th></tr></thead><tbody>' +
      rows.map((c, i) =>
        '<tr>' +
        '<td><input data-f="term" data-i="' + i + '" value="' + esc(c.term) + '"></td>' +
        '<td><input data-f="definition" data-i="' + i + '" value="' + esc(c.definition) + '"></td>' +
        '<td><input data-f="section" data-i="' + i + '" value="' + esc(c.section) + '"></td>' +
        '<td><button class="btn btn-danger" data-del="' + i + '">✕</button></td></tr>'
      ).join('') +
      '</tbody></table>' +
      '<div class="row" style="margin-top:10px"><button class="btn" id="rvAdd">+ Add a card</button>' +
      '<button class="btn btn-primary" id="rvSave">Save set</button></div>';
    area.querySelectorAll('input[data-f]').forEach((inp) =>
      inp.addEventListener('input', () => { rows[Number(inp.dataset.i)][inp.dataset.f] = inp.value; })
    );
    area.querySelectorAll('[data-del]').forEach((b) =>
      b.addEventListener('click', () => { rows.splice(Number(b.dataset.del), 1); draw(); })
    );
    document.getElementById('rvAdd').addEventListener('click', () => {
      rows.push({ term: '', definition: '', section: rows.length ? rows[rows.length - 1].section : '' });
      draw();
    });
    document.getElementById('rvSave').addEventListener('click', () => {
      const clean = rows.filter((c) => c.term.trim() && c.definition.trim());
      if (!clean.length) { alert('Add at least one card with a term and a definition.'); return; }
      onSave(clean);
    });
  }
  draw();
}

// ---------------- set menu ----------------
function getSet(id) { return sets.find((s) => s.id === id); }

function renderSetMenu(id) {
  const set = getSet(id);
  if (!set) return renderHome();
  main.innerHTML =
    '<button class="btn" id="backBtn">← All sets</button>' +
    '<h1>' + esc(set.title) + '</h1>' +
    '<p class="muted">' + (set.subject ? esc(set.subject) + ' · ' : '') + set.cards.length + ' cards</p>' +
    '<div class="mode-row">' +
    '<button class="btn btn-primary" id="modeFlash">🃏 Flashcards</button>' +
    '<button class="btn btn-primary" id="modeMcq">❓ Multiple choice</button>' +
    '<button class="btn btn-primary" id="modeType">⌨️ Type the answer</button>' +
    '</div>' +
    (isAdmin
      ? '<div class="panel"><h2>Admin</h2><div class="row">' +
        '<button class="btn" id="editSetBtn">Edit cards</button>' +
        '<button class="btn btn-danger" id="deleteSetBtn">Delete this set</button></div><div id="editArea"></div></div>'
      : '');
  document.getElementById('backBtn').addEventListener('click', renderHome);
  document.getElementById('modeFlash').addEventListener('click', () => startFlashcards(set));
  document.getElementById('modeMcq').addEventListener('click', () => startMcq(set));
  document.getElementById('modeType').addEventListener('click', () => startType(set));
  if (isAdmin) {
    document.getElementById('deleteSetBtn').addEventListener('click', () => {
      if (!confirm('Delete "' + set.title + '" for good?')) return;
      sets = sets.filter((s) => s.id !== set.id);
      saveSets();
      renderHome();
    });
    document.getElementById('editSetBtn').addEventListener('click', () => {
      renderReview(document.getElementById('editArea'), set.cards, (cards) => {
        set.cards = cards;
        saveSets();
        renderSetMenu(set.id);
      });
    });
  }
}

// ---------------- flashcards ----------------
function startFlashcards(set) {
  let order = shuffle(set.cards);
  let i = 0;
  let flipped = false;
  let known = new Set();
  function draw() {
    const c = order[i];
    main.innerHTML =
      '<button class="btn" id="backBtn">← Back to set</button>' +
      '<div class="progress">Card ' + (i + 1) + ' of ' + order.length + ' · known: ' + known.size + '</div>' +
      '<div class="flashcard" id="fc">' +
      (flipped
        ? '<div><div class="fc-def">' + esc(c.definition) + '</div><div class="fc-hint">' + esc(c.term) + (c.section ? ' · ' + esc(c.section) : '') + '</div></div>'
        : '<div><div class="fc-term">' + esc(c.term) + '</div>' + (c.section ? '<div class="fc-hint">' + esc(c.section) + '</div>' : '') + '<div class="fc-hint">Tap to flip</div></div>') +
      '</div>' +
      '<div class="row" style="margin-top:14px">' +
      '<button class="btn" id="prevBtn">← Prev</button>' +
      '<button class="btn" id="nextBtn">Next →</button>' +
      '<button class="btn" id="shuffleBtn">🔀 Shuffle</button>' +
      '<button class="btn" id="knowBtn">' + (known.has(i) ? '✓ Known' : 'Mark as known') + '</button>' +
      '</div>';
    document.getElementById('backBtn').addEventListener('click', () => renderSetMenu(set.id));
    document.getElementById('fc').addEventListener('click', () => { flipped = !flipped; draw(); });
    document.getElementById('prevBtn').addEventListener('click', () => { i = (i - 1 + order.length) % order.length; flipped = false; draw(); });
    document.getElementById('nextBtn').addEventListener('click', () => { i = (i + 1) % order.length; flipped = false; draw(); });
    document.getElementById('shuffleBtn').addEventListener('click', () => { order = shuffle(set.cards); i = 0; flipped = false; known = new Set(); draw(); });
    document.getElementById('knowBtn').addEventListener('click', () => { known.has(i) ? known.delete(i) : known.add(i); draw(); });
  }
  draw();
}

// ---------------- multiple choice ----------------
function startMcq(set) {
  const questions = shuffle(set.cards).map((card) => {
    const askDefinition = Math.random() < 0.5;
    const pool = set.cards.filter((c) => c !== card);
    const distractors = shuffle(pool).slice(0, 3);
    const options = shuffle([card, ...distractors]);
    return { card, askDefinition, options };
  });
  let i = 0, score = 0, answered = false;
  const missed = [];
  function draw() {
    if (i >= questions.length) {
      main.innerHTML =
        '<h1>Done!</h1><p class="score-big">' + score + ' / ' + questions.length + '</p>' +
        (missed.length
          ? '<h2>Review these:</h2>' + missed.map((c) => '<p><strong>' + esc(c.term) + '</strong> — ' + esc(c.definition) + '</p>').join('')
          : '<p>Perfect score. 🎉</p>') +
        '<div class="row"><button class="btn btn-primary" id="againBtn">Play again</button>' +
        '<button class="btn" id="backBtn">Back to set</button></div>';
      document.getElementById('againBtn').addEventListener('click', () => startMcq(set));
      document.getElementById('backBtn').addEventListener('click', () => renderSetMenu(set.id));
      return;
    }
    const q = questions[i];
    const prompt = q.askDefinition ? q.card.definition : q.card.term;
    const answerOf = (c) => (q.askDefinition ? c.term : c.definition);
    main.innerHTML =
      '<button class="btn" id="backBtn">← Back to set</button>' +
      '<div class="progress">Question ' + (i + 1) + ' of ' + questions.length + ' · score: ' + score + '</div>' +
      '<div class="panel"><h2 style="margin-top:0">' + esc(prompt) + '</h2>' +
      (q.askDefinition ? '<p class="muted">Which term matches this definition?</p>' : '<p class="muted">What does this term mean?</p>') +
      q.options.map((c, idx) => '<button class="choice" data-idx="' + idx + '">' + esc(answerOf(c)) + '</button>').join('') +
      '<div id="nextArea"></div></div>';
    document.getElementById('backBtn').addEventListener('click', () => renderSetMenu(set.id));
    main.querySelectorAll('.choice').forEach((btn) =>
      btn.addEventListener('click', () => {
        if (answered) return;
        answered = true;
        const chosen = q.options[Number(btn.dataset.idx)];
        const right = chosen === q.card;
        if (right) score++; else missed.push(q.card);
        main.querySelectorAll('.choice').forEach((b) => {
          const c = q.options[Number(b.dataset.idx)];
          if (c === q.card) b.classList.add('correct');
          else if (b === btn) b.classList.add('wrong');
          b.disabled = true;
        });
        document.getElementById('nextArea').innerHTML =
          '<div class="row" style="margin-top:10px"><button class="btn btn-primary" id="nextQ">' +
          (i + 1 >= questions.length ? 'See my score' : 'Next question →') + '</button></div>';
        document.getElementById('nextQ').addEventListener('click', () => { i++; answered = false; draw(); });
      })
    );
  }
  draw();
}

// ---------------- type the answer ----------------
function startType(set) {
  const questions = shuffle(set.cards);
  let i = 0, score = 0;
  const missed = [];
  function draw() {
    if (i >= questions.length) {
      main.innerHTML =
        '<h1>Done!</h1><p class="score-big">' + score + ' / ' + questions.length + '</p>' +
        (missed.length
          ? '<h2>Review these:</h2>' + missed.map((c) => '<p><strong>' + esc(c.term) + '</strong> — ' + esc(c.definition) + '</p>').join('')
          : '<p>Perfect score. 🎉</p>') +
        '<div class="row"><button class="btn btn-primary" id="againBtn">Play again</button>' +
        '<button class="btn" id="backBtn">Back to set</button></div>';
      document.getElementById('againBtn').addEventListener('click', () => startType(set));
      document.getElementById('backBtn').addEventListener('click', () => renderSetMenu(set.id));
      return;
    }
    const c = questions[i];
    main.innerHTML =
      '<button class="btn" id="backBtn">← Back to set</button>' +
      '<div class="progress">Question ' + (i + 1) + ' of ' + questions.length + ' · score: ' + score + '</div>' +
      '<div class="panel"><h2 style="margin-top:0">' + esc(c.definition) + '</h2>' +
      '<p class="muted">Type the term. (Accents and capitals don\'t have to be perfect.)</p>' +
      '<label>Your answer <input type="text" id="typeInput" autocomplete="off"></label>' +
      '<div class="row"><button class="btn btn-primary" id="checkBtn">Check</button></div>' +
      '<p id="typeMsg"></p><div id="typeNext"></div></div>';
    document.getElementById('backBtn').addEventListener('click', () => renderSetMenu(set.id));
    const input = document.getElementById('typeInput');
    input.focus();
    function check() {
      const ok = norm(input.value) === norm(c.term);
      if (ok) score++; else missed.push(c);
      document.getElementById('typeMsg').innerHTML = ok
        ? '✅ Correct!'
        : '❌ It was <strong>' + esc(c.term) + '</strong>.';
      document.getElementById('checkBtn').disabled = true;
      input.disabled = true;
      document.getElementById('typeNext').innerHTML =
        '<div class="row"><button class="btn btn-primary" id="nextQ">' +
        (i + 1 >= questions.length ? 'See my score' : 'Next question →') + '</button></div>';
      document.getElementById('nextQ').addEventListener('click', () => { i++; draw(); });
    }
    document.getElementById('checkBtn').addEventListener('click', check);
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') check(); });
  }
  draw();
}

// ---------------- admin passcode ----------------
async function sha256Hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
}
const passDialog = document.getElementById('passDialog');
adminBtn.addEventListener('click', () => {
  if (isAdmin) {
    isAdmin = false;
    renderHome();
    return;
  }
  const setting = !localStorage.getItem(LS_PASS);
  document.getElementById('passTitle').textContent = setting ? 'Set an admin passcode' : 'Admin';
  document.getElementById('passHint').textContent = setting
    ? 'Choose a passcode for adding and editing sets on this device. Practising is always open.'
    : 'Enter the admin passcode to add or edit sets. Practising is always open.';
  document.getElementById('passSubmit').textContent = setting ? 'Set passcode' : 'Unlock';
  document.getElementById('passError').textContent = '';
  document.getElementById('passInput').value = '';
  passDialog.showModal();
});
document.getElementById('passCancel').addEventListener('click', () => passDialog.close());
document.getElementById('passForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const value = document.getElementById('passInput').value;
  const hash = await sha256Hex(value);
  const stored = localStorage.getItem(LS_PASS);
  if (!stored) {
    localStorage.setItem(LS_PASS, hash);
    isAdmin = true;
    passDialog.close();
    renderHome();
  } else if (hash === stored) {
    isAdmin = true;
    passDialog.close();
    renderHome();
  } else {
    document.getElementById('passError').textContent = 'Wrong passcode.';
  }
});
document.getElementById('brandHome').addEventListener('click', renderHome);

renderHome();
