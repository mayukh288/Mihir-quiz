'use strict';

const main = document.getElementById('main');
const adminBtn = document.getElementById('adminBtn');
const aiBadge = document.getElementById('aiBadge');
let isAdmin = false;
let aiEnabled = false;
let sets = [];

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
async function api(url, opts) {
  const res = await fetch(url, opts);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Request failed (' + res.status + ')');
  return data;
}

// ---------------- home ----------------
async function loadSets() {
  sets = await api('/api/sets');
}
async function renderHome() {
  await loadSets();
  adminBtn.textContent = isAdmin ? 'Log out (admin)' : 'Admin login';
  let html = '<h1>Quiz sets</h1>';
  if (!sets.length) html += '<p class="muted">No sets yet. An admin can add the first one below.</p>';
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
  return (
    '<div class="panel"><h2>Add a new set (admin)</h2>' +
    '<div class="row">' +
    '<button class="btn btn-primary" id="addPhotosBtn">📷 From photos (AI)</button>' +
    '<button class="btn" id="addPasteBtn">📋 Paste text</button>' +
    '<button class="btn" id="addManualBtn">✏️ Type cards manually</button>' +
    '</div>' +
    (aiEnabled ? '' : '<p class="muted">AI photo parsing is off: the server has no OPENAI_API_KEY set. Paste and manual entry still work.</p>') +
    '<div id="adminWork"></div></div>'
  );
}

function wireAdminPanel() {
  const work = document.getElementById('adminWork');
  document.getElementById('addPhotosBtn').addEventListener('click', () => {
    work.innerHTML =
      '<h2>Photos → quiz set</h2>' +
      '<label>Set title (optional — the AI suggests one) <input type="text" id="photoTitle"></label>' +
      '<label>Subject (optional) <input type="text" id="photoSubject" placeholder="e.g. Sciences humaines 8"></label>' +
      '<label>Photos of the worksheet (up to 6) <input type="file" id="photoFiles" accept="image/*" multiple></label>' +
      '<div class="row"><button class="btn btn-primary" id="parseBtn">Parse photos with AI</button></div>' +
      '<p id="parseMsg" class="muted"></p><div id="reviewArea"></div>';
    document.getElementById('parseBtn').addEventListener('click', async () => {
      const files = document.getElementById('photoFiles').files;
      const msg = document.getElementById('parseMsg');
      if (!files.length) { msg.textContent = 'Choose at least one photo first.'; return; }
      const fd = new FormData();
      for (const f of files) fd.append('photos', f);
      msg.textContent = 'Reading the photos with AI… this can take a few seconds.';
      try {
        const result = await api('/api/parse', { method: 'POST', body: fd });
        const titleInput = document.getElementById('photoTitle');
        if (!titleInput.value && result.title) titleInput.value = result.title;
        msg.textContent = 'Found ' + result.cards.length + ' cards. Check and fix anything, then save.';
        renderReview(document.getElementById('reviewArea'), result.cards, async (cards) => {
          const set = await api('/api/sets', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              title: titleInput.value || result.title || 'Untitled set',
              subject: document.getElementById('photoSubject').value,
              cards,
            }),
          });
          renderSetMenu(set.id);
        });
      } catch (e) {
        msg.textContent = e.message;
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
    document.getElementById('pasteParseBtn').addEventListener('click', async () => {
      const msg = document.getElementById('pasteMsg');
      try {
        const result = await api('/api/parse-text', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: document.getElementById('pasteText').value }),
        });
        msg.textContent = 'Found ' + result.cards.length + ' cards. Check and fix anything, then save.';
        renderReview(document.getElementById('reviewArea'), result.cards, async (cards) => {
          const set = await api('/api/sets', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              title: document.getElementById('pasteTitle').value || 'Untitled set',
              subject: document.getElementById('pasteSubject').value,
              cards,
            }),
          });
          renderSetMenu(set.id);
        });
      } catch (e) {
        msg.textContent = e.message;
      }
    });
  });
  document.getElementById('addManualBtn').addEventListener('click', () => {
    work.innerHTML =
      '<h2>Type cards manually</h2>' +
      '<label>Set title <input type="text" id="manualTitle"></label>' +
      '<label>Subject (optional) <input type="text" id="manualSubject"></label>' +
      '<div id="reviewArea"></div>';
    renderReview(document.getElementById('reviewArea'), [{ term: '', definition: '', section: '' }], async (cards) => {
      const set = await api('/api/sets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: document.getElementById('manualTitle').value || 'Untitled set',
          subject: document.getElementById('manualSubject').value,
          cards,
        }),
      });
      renderSetMenu(set.id);
    });
  });
}

// Editable card table used before saving (and when editing a set).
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
    document.getElementById('rvSave').addEventListener('click', async () => {
      const clean = rows.filter((c) => c.term.trim() && c.definition.trim());
      if (!clean.length) { alert('Add at least one card with a term and a definition.'); return; }
      await onSave(clean);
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
    (set.subject ? '<p class="muted">' + esc(set.subject) + ' · ' : '<p class="muted">') + set.cards.length + ' cards</p>' +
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
    document.getElementById('deleteSetBtn').addEventListener('click', async () => {
      if (!confirm('Delete "' + set.title + '" for good?')) return;
      await api('/api/sets/' + set.id, { method: 'DELETE' });
      renderHome();
    });
    document.getElementById('editSetBtn').addEventListener('click', () => {
      renderReview(document.getElementById('editArea'), set.cards, async (cards) => {
        await api('/api/sets/' + set.id, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: set.title, subject: set.subject, cards }),
        });
        await loadSets();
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

// ---------------- login ----------------
const loginDialog = document.getElementById('loginDialog');
adminBtn.addEventListener('click', async () => {
  if (isAdmin) {
    await api('/api/logout', { method: 'POST' });
    isAdmin = false;
    renderHome();
  } else {
    document.getElementById('loginError').textContent = '';
    loginDialog.showModal();
  }
});
document.getElementById('loginCancel').addEventListener('click', () => loginDialog.close());
document.getElementById('loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await api('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: document.getElementById('loginUser').value,
        password: document.getElementById('loginPass').value,
      }),
    });
    isAdmin = true;
    loginDialog.close();
    renderHome();
  } catch (err) {
    document.getElementById('loginError').textContent = err.message;
  }
});
document.getElementById('brandHome').addEventListener('click', renderHome);

// ---------------- boot ----------------
(async function boot() {
  try {
    const me = await api('/api/me');
    isAdmin = me.admin;
    aiEnabled = me.aiEnabled;
    aiBadge.textContent = 'AI photo parsing: ' + (aiEnabled ? 'on' : 'off (no API key)');
  } catch { /* ignore */ }
  renderHome();
})();
