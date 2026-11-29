'use strict';

/* Mihir's Quiz Practice — server edition.
   Sets live on the server; admin uses the server login; photo parsing is
   done by the server with its own OpenAI key.
   UI language: French by default (like Mihir's school quizzes), English
   available from the header toggle. Card content is never auto-translated.
   An AI pass on the server can proofread the French and fill in English
   glosses (term_en / definition_en), kept in the data and exports. */

const LS_LANG = 'mq_lang';

const STRINGS = {
  en: {
    brand: "📚 Mihir's Quiz Practice",
    adminLogin: 'Admin login',
    logoutAdmin: 'Log out (admin)',
    quizSets: 'Quiz sets',
    noSets: 'No sets yet. An admin can add the first one below.',
    cards: '{n} cards',
    addNewSet: 'Add a new set (admin)',
    fromPhotos: '📷 New set from photos (AI)',
    photosHint: 'Upload pictures of class notes or a whiteboard and AI builds a brand-new set from them, sections included. You review the cards before saving.',
    translateShow: 'Translate the question',
    translateHide: 'Hide translation',
    translating: 'Translating…',
    glossMissing: 'No translation saved for this card yet — add one in Admin, or run the French check on the set.',
    listen: 'Listen',
    listenAnswer: 'Hear the answer',
    pasteTextBtn: '📋 Paste text',
    typeManuallyBtn: '✏️ Type cards manually',
    aiOffNote: 'AI photo parsing is off: the server has no OPENAI_API_KEY set. Paste and manual entry still work.',
    aiBadgeOn: 'AI photo parsing: on',
    aiBadgeOff: 'AI photo parsing: off (no API key)',
    photosTitle: 'Photos → quiz set',
    setTitleOptional: 'Set title (optional — the AI suggests one)',
    subjectOptional: 'Subject (optional)',
    subjectPlaceholder: 'e.g. Sciences humaines 8',
    photosLabel: 'Photos of the worksheet (up to 6)',
    parseBtn: 'Parse photos with AI',
    needPhoto: 'Choose at least one photo first.',
    readingPhotos: 'Reading the photos with AI… this can take a few seconds.',
    foundCards: 'Found {n} cards. Check and fix anything, then save.',
    untitledSet: 'Untitled set',
    pasteTitle: 'Paste text → quiz set',
    setTitle: 'Set title',
    pasteInstructions: 'One pair per line, as “term - definition”. A line ending with “:” starts a new section.',
    pastePlaceholder: 'Sabbat - le jour de repos pour les juifs',
    readTextBtn: 'Read the text',
    manualTitle: 'Type cards manually',
    thTerm: 'Term',
    thDefinition: 'Definition',
    thSection: 'Section',
    thTermEn: 'Term (EN)',
    thDefEn: 'Definition (EN)',
    addCard: '+ Add a card',
    saveSet: 'Save set',
    needOneCard: 'Add at least one card with a term and a definition.',
    checkFrenchBtn: '✨ Check French + translations (AI)',
    checkingFrench: 'Checking the French with AI…',
    frenchChecked: 'French check done — {n} card(s) corrected (highlighted green). Review, then save.',
    allSets: '← All sets',
    allSubjects: '← All subjects',
    subjects: 'Subjects',
    setsCount: '{n} sets',
    otherSubject: 'Other',
    flashcards: '🃏 Flashcards',
    multipleChoice: '❓ Multiple choice',
    typeAnswer: '⌨️ Type the answer',
    adminPanel: 'Admin',
    editCards: 'Edit cards',
    deleteSet: 'Delete this set',
    deleteConfirm: 'Delete "{title}" for good?',
    backToSet: '← Back to set',
    cardOf: 'Card {i} of {n} · known: {k}',
    tapToFlip: 'Tap to flip',
    prev: '← Prev',
    next: 'Next →',
    shuffle: '🔀 Shuffle',
    markKnown: 'Mark as known',
    knownState: '✓ Known',
    questionOf: 'Question {i} of {n} · score: {s}',
    mcqAskTerm: 'Which term matches this definition?',
    mcqAskDef: 'What does this term mean?',
    done: 'Done!',
    reviewThese: 'Review these:',
    perfect: 'Perfect score. 🎉',
    playAgain: 'Play again',
    backToSetBtn: 'Back to set',
    nextQuestion: 'Next question →',
    seeScore: 'See my score',
    typePrompt: "Type the term. (Accents and capitals don't have to be perfect.)",
    yourAnswer: 'Your answer',
    check: 'Check',
    correct: '✅ Correct!',
    itWas: '❌ It was ',
    requestFailed: 'Request failed ({status})',
    loginTitle: 'Admin login',
    loginHint: 'Only needed to add or edit quiz sets. Practising is open.',
    usernameLabel: 'Username',
    passwordLabel: 'Password',
    cancel: 'Cancel',
    loginBtn: 'Log in',
  },
  fr: {
    brand: '📚 Quiz de Mihir',
    adminLogin: 'Connexion admin',
    logoutAdmin: 'Quitter (admin)',
    quizSets: 'Ensembles de quiz',
    noSets: 'Aucun ensemble pour l’instant. Un admin peut ajouter le premier ci-dessous.',
    cards: '{n} cartes',
    addNewSet: 'Ajouter un ensemble (admin)',
    fromPhotos: '📷 Nouvel ensemble à partir de photos (IA)',
    photosHint: 'Téléverse des photos de notes de cours ou d’un tableau : l’IA crée un tout nouvel ensemble, avec les sections. Tu vérifies les cartes avant d’enregistrer.',
    translateShow: 'Traduire la question',
    translateHide: 'Masquer la traduction',
    translating: 'Traduction…',
    glossMissing: 'Aucune traduction enregistrée pour cette carte — ajoute-la dans Admin ou lance la vérification du français.',
    listen: 'Écouter',
    listenAnswer: 'Écouter la réponse',
    pasteTextBtn: '📋 Coller du texte',
    typeManuallyBtn: '✏️ Saisir les cartes à la main',
    aiOffNote: 'La lecture de photos par IA est désactivée : le serveur n’a pas de clé OPENAI_API_KEY. Le texte collé et la saisie à la main fonctionnent toujours.',
    aiBadgeOn: 'Lecture de photos par IA : activée',
    aiBadgeOff: 'Lecture de photos par IA : désactivée (aucune clé API)',
    photosTitle: 'Photos → ensemble de quiz',
    setTitleOptional: 'Titre de l’ensemble (optionnel — l’IA en suggère un)',
    subjectOptional: 'Matière (optionnel)',
    subjectPlaceholder: 'ex. Sciences humaines 8',
    photosLabel: 'Photos de la feuille de travail (jusqu’à 6)',
    parseBtn: 'Lire les photos avec l’IA',
    needPhoto: 'Choisis d’abord au moins une photo.',
    readingPhotos: 'Lecture des photos avec l’IA… ça peut prendre quelques secondes.',
    foundCards: '{n} cartes trouvées. Vérifie et corrige au besoin, puis enregistre.',
    untitledSet: 'Ensemble sans titre',
    pasteTitle: 'Texte → ensemble de quiz',
    setTitle: 'Titre de l’ensemble',
    pasteInstructions: 'Une paire par ligne, comme « terme - définition ». Une ligne qui se termine par « : » commence une nouvelle section.',
    pastePlaceholder: 'Sabbat - le jour de repos pour les juifs',
    readTextBtn: 'Lire le texte',
    manualTitle: 'Saisir les cartes à la main',
    thTerm: 'Terme',
    thDefinition: 'Définition',
    thSection: 'Section',
    thTermEn: 'Terme (EN)',
    thDefEn: 'Définition (EN)',
    addCard: '+ Ajouter une carte',
    saveSet: 'Enregistrer l’ensemble',
    needOneCard: 'Ajoute au moins une carte avec un terme et une définition.',
    checkFrenchBtn: '✨ Vérifier le français + traductions (IA)',
    checkingFrench: 'Vérification du français avec l’IA…',
    frenchChecked: 'Vérification terminée — {n} carte(s) corrigée(s) (surlignées en vert). Vérifie, puis enregistre.',
    allSets: '← Tous les ensembles',
    allSubjects: '← Toutes les matières',
    subjects: 'Matières',
    setsCount: '{n} ensembles',
    otherSubject: 'Autres',
    flashcards: '🃏 Cartes mémoire',
    multipleChoice: '❓ Choix multiple',
    typeAnswer: '⌨️ Écris la réponse',
    adminPanel: 'Admin',
    editCards: 'Modifier les cartes',
    deleteSet: 'Supprimer cet ensemble',
    deleteConfirm: 'Supprimer « {title} » pour de bon?',
    backToSet: '← Retour à l’ensemble',
    cardOf: 'Carte {i} sur {n} · connues : {k}',
    tapToFlip: 'Touche pour retourner',
    prev: '← Précédent',
    next: 'Suivant →',
    shuffle: '🔀 Mélanger',
    markKnown: 'Je le sais',
    knownState: '✓ Su',
    questionOf: 'Question {i} sur {n} · pointage : {s}',
    mcqAskTerm: 'Quel terme correspond à cette définition?',
    mcqAskDef: 'Que signifie ce terme?',
    done: 'Terminé!',
    reviewThese: 'À revoir :',
    perfect: 'Pointage parfait. 🎉',
    playAgain: 'Rejouer',
    backToSetBtn: 'Retour à l’ensemble',
    nextQuestion: 'Question suivante →',
    seeScore: 'Voir mon pointage',
    typePrompt: 'Écris le terme. (Les accents et les majuscules n’ont pas besoin d’être parfaits.)',
    yourAnswer: 'Ta réponse',
    check: 'Vérifier',
    correct: '✅ Correct!',
    itWas: '❌ C’était ',
    requestFailed: 'La requête a échoué ({status})',
    loginTitle: 'Connexion admin',
    loginHint: 'Seulement nécessaire pour ajouter ou modifier des ensembles. La pratique est ouverte.',
    usernameLabel: 'Nom d’utilisateur',
    passwordLabel: 'Mot de passe',
    cancel: 'Annuler',
    loginBtn: 'Se connecter',
  },
};

let lang = 'fr'; /* UI language is fixed to French — the header FR/EN toggle was removed. */
function t(key, vars) {
  let s = (STRINGS[lang] && STRINGS[lang][key]) || STRINGS.en[key] || key;
  if (vars) for (const k of Object.keys(vars)) s = s.replace('{' + k + '}', String(vars[k]));
  return s;
}

const main = document.getElementById('main');
const adminBtn = document.getElementById('adminBtn');
const aiBadge = document.getElementById('aiBadge');
let isAdmin = false;
let aiEnabled = false;
let booted = false;
let sets = [];
let currentScreen = 'home';
let currentSetId = null;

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
function blankCard(c) {
  return {
    term: String(c.term || ''),
    definition: String(c.definition || ''),
    section: String(c.section || ''),
    term_en: String(c.term_en || ''),
    definition_en: String(c.definition_en || ''),
  };
}
async function api(url, opts) {
  const res = await fetch(url, opts);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || t('requestFailed', { status: res.status }));
  return data;
}

/* The French-check pass (server endpoint; admin session required). */
async function aiCheck(cards) {
  const result = await api('/api/check-french', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ cards }),
  });
  return (result.cards || []).map((c) => ({
    term: c.term, definition: c.definition, section: c.section,
    term_en: c.term_en, definition_en: c.definition_en,
    _changed: Boolean(c.changed),
  }));
}

// ---------------- speech + question tools ----------------
function speakText(text, lng) {
  try {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(String(text || ''));
    u.lang = lng || 'fr-FR';
    const voice = window.speechSynthesis.getVoices().find((v) => v.lang && v.lang.toLowerCase().startsWith(u.lang.slice(0, 2)));
    if (voice) u.voice = voice;
    window.speechSynthesis.speak(u);
  } catch { /* speech is best-effort */ }
}
/* Tools row shown with every practice question: read the question aloud,
   translate ONLY the question (never the answer), and — once the answer is
   revealed — read the answer aloud too. */
function questionToolsHtml() {
  return '<div class="row qtools">' +
    '<button class="btn mini" id="qSpeakBtn" type="button">🔊 ' + t('listen') + '</button>' +
    '<button class="btn mini" id="qTrBtn" type="button">🌐 ' + t('translateShow') + '</button></div>' +
    '<div id="qGloss"></div>';
}
function wireQuestionTools(getCard, getSide, getSpeakText) {
  const speakBtn = document.getElementById('qSpeakBtn');
  if (speakBtn) speakBtn.addEventListener('click', () => speakText(getSpeakText()));
  const trBtn = document.getElementById('qTrBtn');
  const glossEl = document.getElementById('qGloss');
  if (!trBtn || !glossEl) return;
  let shown = false;
  trBtn.addEventListener('click', async () => {
    if (shown) { glossEl.innerHTML = ''; trBtn.innerHTML = '🌐 ' + t('translateShow'); shown = false; return; }
    const card = getCard();
    const side = getSide();
    let gloss = side === 'term' ? card.term_en : card.definition_en;
    if (!gloss) {
      trBtn.disabled = true;
      trBtn.textContent = t('translating');
      try {
        const tr = await translateCardWithAI(card);
        card.term_en = tr.term_en;
        card.definition_en = tr.definition_en;
        gloss = side === 'term' ? card.term_en : card.definition_en;
        try { if (typeof saveSets === 'function') saveSets(); } catch { /* best-effort */ }
      } catch { /* no gloss available */ }
      trBtn.disabled = false;
    }
    glossEl.innerHTML = gloss
      ? '<p class="gloss">' + esc(gloss) + ' <button class="btn mini" id="gSpeakBtn" type="button">🔊</button></p>'
      : '<p class="gloss">' + t('glossMissing') + '</p>';
    const gBtn = document.getElementById('gSpeakBtn');
    if (gBtn) gBtn.addEventListener('click', () => speakText(gloss, 'en-US'));
    trBtn.innerHTML = '🌐 ' + t('translateHide');
    shown = true;
  });
}
function answerSpeakHtml() {
  return '<button class="btn mini" id="aSpeakBtn" type="button">🔊 ' + t('listenAnswer') + '</button>';
}
function wireAnswerSpeak(getText) {
  const b = document.getElementById('aSpeakBtn');
  if (b) b.addEventListener('click', () => speakText(getText()));
}
function reviewLinesHtml(cards) {
  return cards.map((c, idx) =>
    '<p><strong>' + esc(c.term) + '</strong> — ' + esc(c.definition) +
    ' <button class="btn mini" data-say="' + idx + ':t" type="button">🔊 terme</button>' +
    ' <button class="btn mini" data-say="' + idx + ':d" type="button">🔊 définition</button></p>'
  ).join('');
}
function wireReviewSpeak(cards) {
  main.querySelectorAll('[data-say]').forEach((b) =>
    b.addEventListener('click', () => {
      const parts = b.dataset.say.split(':');
      const c = cards[Number(parts[0])];
      if (c) speakText(parts[1] === 't' ? c.term : c.definition);
    })
  );
}
async function translateCardWithAI(card) {
  const resp = await fetch('/api/translate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ term: card.term, definition: card.definition }),
  });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) throw new Error(data.error || 'Translation failed.');
  return { term_en: String(data.term_en || '').trim(), definition_en: String(data.definition_en || '').trim() };
}

// ---------------- language ----------------
function applyLang() {
  document.documentElement.lang = lang;
  document.getElementById('brandHome').textContent = t('brand');
  adminBtn.textContent = isAdmin ? t('logoutAdmin') : t('adminLogin');
  if (booted) aiBadge.textContent = aiEnabled ? t('aiBadgeOn') : t('aiBadgeOff');
  document.getElementById('loginTitle').textContent = t('loginTitle');
  document.getElementById('loginHint').textContent = t('loginHint');
  document.getElementById('loginUserLabel').textContent = t('usernameLabel');
  document.getElementById('loginPassLabel').textContent = t('passwordLabel');
  document.getElementById('loginCancel').textContent = t('cancel');
  document.getElementById('loginSubmit').textContent = t('loginBtn');
}

// ---------------- home ----------------
async function loadSets() {
  sets = await api('/api/sets');
}
function subjectOf(s) {
  return (s.subject || '').trim() || t('otherSubject');
}
function subjectGroups() {
  const order = [];
  const map = new Map();
  for (const s of sets) {
    const sub = subjectOf(s);
    if (!map.has(sub)) { map.set(sub, []); order.push(sub); }
    map.get(sub).push(s);
  }
  return order.map((name) => ({ name, sets: map.get(name) }));
}
function renderSubject(name) {
  currentScreen = 'subject';
  currentSetId = null;
  const group = subjectGroups().find((g) => g.name === name);
  if (!group) return renderHome();
  let html = '<button class="btn" id="backBtn">' + t('allSubjects') + '</button>';
  html += '<h1>' + esc(name) + '</h1>';
  html += '<div class="set-grid">';
  for (const s of group.sets) {
    html +=
      '<div class="set-card" data-open="' + s.id + '">' +
      '<h3>' + esc(s.title) + '</h3>' +
      '<div class="count">' + t('cards', { n: s.cards.length }) + '</div></div>';
  }
  html += '</div>';
  main.innerHTML = html;
  document.getElementById('backBtn').addEventListener('click', renderHome);
  main.querySelectorAll('[data-open]').forEach((el) =>
    el.addEventListener('click', () => renderSetMenu(el.dataset.open))
  );
}
async function renderHome() {
  currentScreen = 'home';
  currentSetId = null;
  await loadSets();
  applyLang();
  let html = '<h1>' + t('subjects') + '</h1>';
  if (!sets.length) html += '<p class="muted">' + t('noSets') + '</p>';
  html += '<div class="set-grid">';
  for (const g of subjectGroups()) {
    const total = g.sets.reduce((n, s) => n + s.cards.length, 0);
    html +=
      '<div class="set-card" data-subject="' + esc(g.name) + '">' +
      '<h3>' + esc(g.name) + '</h3>' +
      '<div class="count">' + t('setsCount', { n: g.sets.length }) + ' · ' + t('cards', { n: total }) + '</div></div>';
  }
  html += '</div>';
  if (isAdmin) html += renderAdminPanel();
  main.innerHTML = html;
  main.querySelectorAll('[data-subject]').forEach((el) =>
    el.addEventListener('click', () => renderSubject(el.dataset.subject))
  );
  if (isAdmin) wireAdminPanel();
}

function renderAdminPanel() {
  return (
    '<div class="panel"><h2>' + t('addNewSet') + '</h2>' +
    '<div class="row">' +
    '<button class="btn btn-primary" id="addPhotosBtn">' + t('fromPhotos') + '</button>' +
    '<button class="btn" id="addPasteBtn">' + t('pasteTextBtn') + '</button>' +
    '<button class="btn" id="addManualBtn">' + t('typeManuallyBtn') + '</button>' +
    '</div>' +
    (aiEnabled ? '' : '<p class="muted">' + t('aiOffNote') + '</p>') +
    '<div id="adminWork"></div></div>'
  );
}

function wireAdminPanel() {
  const work = document.getElementById('adminWork');
  document.getElementById('addPhotosBtn').addEventListener('click', () => {
    work.innerHTML =
      '<h2>' + t('photosTitle') + '</h2>' +
      '<label>' + t('setTitleOptional') + ' <input type="text" id="photoTitle"></label>' +
      '<label>' + t('subjectOptional') + ' <input type="text" id="photoSubject" placeholder="' + t('subjectPlaceholder') + '"></label>' +
      '<label>' + t('photosLabel') + ' <input type="file" id="photoFiles" accept="image/*" multiple></label>' +
      '<div class="row"><button class="btn btn-primary" id="parseBtn">' + t('parseBtn') + '</button></div>' +
      '<p id="parseMsg" class="muted"></p><div id="reviewArea"></div>';
    document.getElementById('parseBtn').addEventListener('click', async () => {
      const files = document.getElementById('photoFiles').files;
      const msg = document.getElementById('parseMsg');
      if (!files.length) { msg.textContent = t('needPhoto'); return; }
      const fd = new FormData();
      for (const f of files) fd.append('photos', f);
      msg.textContent = t('readingPhotos');
      try {
        const result = await api('/api/parse', { method: 'POST', body: fd });
        const titleInput = document.getElementById('photoTitle');
        if (!titleInput.value && result.title) titleInput.value = result.title;
        msg.textContent = t('foundCards', { n: result.cards.length });
        renderReview(document.getElementById('reviewArea'), result.cards, async (cards) => {
          const set = await api('/api/sets', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              title: titleInput.value || result.title || t('untitledSet'),
              subject: document.getElementById('photoSubject').value,
              cards,
            }),
          });
          renderSetMenu(set.id);
        }, { check: aiCheck });
      } catch (e) {
        msg.textContent = e.message;
      }
    });
  });
  document.getElementById('addPasteBtn').addEventListener('click', () => {
    work.innerHTML =
      '<h2>' + t('pasteTitle') + '</h2>' +
      '<label>' + t('setTitle') + ' <input type="text" id="pasteTitle"></label>' +
      '<label>' + t('subjectOptional') + ' <input type="text" id="pasteSubject"></label>' +
      '<label>' + t('pasteInstructions') +
      '<textarea id="pasteText" placeholder="' + t('pastePlaceholder') + '"></textarea></label>' +
      '<div class="row"><button class="btn btn-primary" id="pasteParseBtn">' + t('readTextBtn') + '</button></div>' +
      '<p id="pasteMsg" class="muted"></p><div id="reviewArea"></div>';
    document.getElementById('pasteParseBtn').addEventListener('click', async () => {
      const msg = document.getElementById('pasteMsg');
      try {
        const result = await api('/api/parse-text', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: document.getElementById('pasteText').value }),
        });
        msg.textContent = t('foundCards', { n: result.cards.length });
        renderReview(document.getElementById('reviewArea'), result.cards, async (cards) => {
          const set = await api('/api/sets', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              title: document.getElementById('pasteTitle').value || t('untitledSet'),
              subject: document.getElementById('pasteSubject').value,
              cards,
            }),
          });
          renderSetMenu(set.id);
        }, { check: aiCheck });
      } catch (e) {
        msg.textContent = e.message;
      }
    });
  });
  document.getElementById('addManualBtn').addEventListener('click', () => {
    work.innerHTML =
      '<h2>' + t('manualTitle') + '</h2>' +
      '<label>' + t('setTitle') + ' <input type="text" id="manualTitle"></label>' +
      '<label>' + t('subjectOptional') + ' <input type="text" id="manualSubject"></label>' +
      '<div id="reviewArea"></div>';
    renderReview(document.getElementById('reviewArea'), [{ term: '', definition: '', section: '' }], async (cards) => {
      const set = await api('/api/sets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: document.getElementById('manualTitle').value || t('untitledSet'),
          subject: document.getElementById('manualSubject').value,
          cards,
        }),
      });
      renderSetMenu(set.id);
    }, { check: aiCheck });
  });
}

// ---------------- review table ----------------
/* opts.check: async (cards) => corrected cards with _changed flags.
   opts.autoCheck: run the check as soon as the table is drawn. */
function renderReview(area, cards, onSave, opts) {
  opts = opts || {};
  let rows = cards.map(blankCard);
  let changedIdx = new Set();
  let statusText = '';
  function draw() {
    area.innerHTML =
      (opts.check
        ? '<div class="row" style="margin-top:10px"><button class="btn" id="rvCheck">' + t('checkFrenchBtn') + '</button>' +
          '<span id="rvMsg" class="muted">' + esc(statusText) + '</span></div>'
        : '') +
      '<table class="cards"><thead><tr><th>' + t('thTerm') + '</th><th>' + t('thDefinition') + '</th><th>' + t('thSection') + '</th><th>' + t('thTermEn') + '</th><th>' + t('thDefEn') + '</th><th></th></tr></thead><tbody>' +
      rows.map((c, i) =>
        '<tr' + (changedIdx.has(i) ? ' class="row-changed"' : '') + '>' +
        '<td><input data-f="term" data-i="' + i + '" value="' + esc(c.term) + '"></td>' +
        '<td><input data-f="definition" data-i="' + i + '" value="' + esc(c.definition) + '"></td>' +
        '<td><input data-f="section" data-i="' + i + '" value="' + esc(c.section) + '"></td>' +
        '<td><input data-f="term_en" data-i="' + i + '" value="' + esc(c.term_en) + '"></td>' +
        '<td><input data-f="definition_en" data-i="' + i + '" value="' + esc(c.definition_en) + '"></td>' +
        '<td><button class="btn btn-danger" data-del="' + i + '">✕</button></td></tr>'
      ).join('') +
      '</tbody></table>' +
      '<div class="row" style="margin-top:10px"><button class="btn" id="rvAdd">' + t('addCard') + '</button>' +
      '<button class="btn btn-primary" id="rvSave">' + t('saveSet') + '</button></div>';
    area.querySelectorAll('input[data-f]').forEach((inp) =>
      inp.addEventListener('input', () => { rows[Number(inp.dataset.i)][inp.dataset.f] = inp.value; })
    );
    area.querySelectorAll('[data-del]').forEach((b) =>
      b.addEventListener('click', () => { rows.splice(Number(b.dataset.del), 1); changedIdx = new Set(); draw(); })
    );
    document.getElementById('rvAdd').addEventListener('click', () => {
      rows.push(blankCard({ section: rows.length ? rows[rows.length - 1].section : '' }));
      draw();
    });
    document.getElementById('rvSave').addEventListener('click', async () => {
      const clean = rows.map(blankCard).filter((c) => c.term.trim() && c.definition.trim());
      if (!clean.length) { alert(t('needOneCard')); return; }
      await onSave(clean);
    });
    const checkBtn = document.getElementById('rvCheck');
    if (checkBtn) checkBtn.addEventListener('click', runCheck);
  }
  async function runCheck() {
    const btn = document.getElementById('rvCheck');
    const msg = document.getElementById('rvMsg');
    if (btn) btn.disabled = true;
    if (msg) msg.textContent = t('checkingFrench');
    try {
      const fixed = await opts.check(rows.map(blankCard));
      changedIdx = new Set();
      fixed.forEach((c, i) => { if (c._changed) changedIdx.add(i); });
      rows = fixed.map(blankCard);
      statusText = t('frenchChecked', { n: changedIdx.size });
    } catch (err) {
      statusText = err.message;
    }
    draw();
  }
  draw();
  if (opts.autoCheck && opts.check) runCheck();
}

// ---------------- set menu ----------------
function getSet(id) { return sets.find((s) => s.id === id); }

function renderSetMenu(id) {
  const set = getSet(id);
  if (!set) return renderHome();
  currentScreen = 'setmenu';
  currentSetId = id;
  main.innerHTML =
    '<button class="btn" id="backBtn">← ' + esc(subjectOf(set)) + '</button>' +
    '<h1>' + esc(set.title) + '</h1>' +
    '<p class="muted">' + (set.subject ? esc(set.subject) + ' · ' : '') + t('cards', { n: set.cards.length }) + '</p>' +
    '<div class="mode-row">' +
    '<button class="btn btn-primary" id="modeFlash">' + t('flashcards') + '</button>' +
    '<button class="btn btn-primary" id="modeMcq">' + t('multipleChoice') + '</button>' +
    '<button class="btn btn-primary" id="modeType">' + t('typeAnswer') + '</button>' +
    '</div>' +
    (isAdmin
      ? '<div class="panel"><h2>' + t('adminPanel') + '</h2><div class="row">' +
        '<button class="btn" id="editSetBtn">' + t('editCards') + '</button>' +
        '<button class="btn" id="checkSetBtn">' + t('checkFrenchBtn') + '</button>' +
        '<button class="btn btn-danger" id="deleteSetBtn">' + t('deleteSet') + '</button></div><div id="editArea"></div></div>'
      : '');
  document.getElementById('backBtn').addEventListener('click', () => renderSubject(subjectOf(set)));
  document.getElementById('modeFlash').addEventListener('click', () => startFlashcards(set));
  document.getElementById('modeMcq').addEventListener('click', () => startMcq(set));
  document.getElementById('modeType').addEventListener('click', () => startType(set));
  if (isAdmin) {
    const saveEdited = async (cards) => {
      await api('/api/sets/' + set.id, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: set.title, subject: set.subject, cards }),
      });
      await loadSets();
      renderSetMenu(set.id);
    };
    document.getElementById('deleteSetBtn').addEventListener('click', async () => {
      if (!confirm(t('deleteConfirm', { title: set.title }))) return;
      const sub = subjectOf(set);
      await api('/api/sets/' + set.id, { method: 'DELETE' });
      await loadSets();
      if (sets.some((s) => subjectOf(s) === sub)) renderSubject(sub);
      else renderHome();
    });
    document.getElementById('editSetBtn').addEventListener('click', () => {
      renderReview(document.getElementById('editArea'), set.cards, saveEdited, { check: aiCheck });
    });
    document.getElementById('checkSetBtn').addEventListener('click', () => {
      renderReview(document.getElementById('editArea'), set.cards, saveEdited, { check: aiCheck, autoCheck: true });
    });
  }
}

// ---------------- flashcards ----------------
function startFlashcards(set) {
  currentScreen = 'practice';
  let order = shuffle(set.cards);
  let i = 0;
  let flipped = false;
  let known = new Set();
  function draw() {
    const c = order[i];
    main.innerHTML =
      '<button class="btn" id="backBtn">' + t('backToSet') + '</button>' +
      '<div class="progress">' + t('cardOf', { i: i + 1, n: order.length, k: known.size }) + '</div>' +
      '<div class="flashcard" id="fc">' +
      (flipped
        ? '<div><div class="fc-def">' + esc(c.definition) + '</div><div class="fc-hint">' + esc(c.term) + (c.section ? ' · ' + esc(c.section) : '') + '</div></div>'
        : '<div><div class="fc-term">' + esc(c.term) + '</div>' + (c.section ? '<div class="fc-hint">' + esc(c.section) + '</div>' : '') + '<div class="fc-hint">' + t('tapToFlip') + '</div></div>') +
      '</div>' +
      questionToolsHtml() +
      '<div class="row" style="margin-top:14px">' +
      '<button class="btn" id="prevBtn">' + t('prev') + '</button>' +
      '<button class="btn" id="nextBtn">' + t('next') + '</button>' +
      '<button class="btn" id="shuffleBtn">' + t('shuffle') + '</button>' +
      '<button class="btn" id="knowBtn">' + (known.has(i) ? t('knownState') : t('markKnown')) + '</button>' +
      '</div>';
    document.getElementById('backBtn').addEventListener('click', () => renderSetMenu(set.id));
    document.getElementById('fc').addEventListener('click', () => { flipped = !flipped; draw(); });
    document.getElementById('prevBtn').addEventListener('click', () => { i = (i - 1 + order.length) % order.length; flipped = false; draw(); });
    document.getElementById('nextBtn').addEventListener('click', () => { i = (i + 1) % order.length; flipped = false; draw(); });
    document.getElementById('shuffleBtn').addEventListener('click', () => { order = shuffle(set.cards); i = 0; flipped = false; known = new Set(); draw(); });
    document.getElementById('knowBtn').addEventListener('click', () => { known.has(i) ? known.delete(i) : known.add(i); draw(); });
    wireQuestionTools(() => order[i], () => 'term', () => (flipped ? order[i].definition : order[i].term));
  }
  draw();
}

// ---------------- multiple choice ----------------
function startMcq(set) {
  currentScreen = 'practice';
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
        '<h1>' + t('done') + '</h1><p class="score-big">' + score + ' / ' + questions.length + '</p>' +
        (missed.length
          ? '<h2>' + t('reviewThese') + '</h2>' + reviewLinesHtml(missed)
          : '<p>' + t('perfect') + '</p>') +
        '<div class="row"><button class="btn btn-primary" id="againBtn">' + t('playAgain') + '</button>' +
        '<button class="btn" id="backBtn">' + t('backToSetBtn') + '</button></div>';
      document.getElementById('againBtn').addEventListener('click', () => startMcq(set));
      wireReviewSpeak(missed);
      document.getElementById('backBtn').addEventListener('click', () => renderSetMenu(set.id));
      return;
    }
    const q = questions[i];
    const prompt = q.askDefinition ? q.card.definition : q.card.term;
    const answerOf = (c) => (q.askDefinition ? c.term : c.definition);
    main.innerHTML =
      '<button class="btn" id="backBtn">' + t('backToSet') + '</button>' +
      '<div class="progress">' + t('questionOf', { i: i + 1, n: questions.length, s: score }) + '</div>' +
      '<div class="panel"><h2 style="margin-top:0">' + esc(prompt) + '</h2>' +
      (q.askDefinition ? '<p class="muted">' + t('mcqAskTerm') + '</p>' : '<p class="muted">' + t('mcqAskDef') + '</p>') +
      questionToolsHtml() +
      q.options.map((c, idx) => '<button class="choice" data-idx="' + idx + '">' + esc(answerOf(c)) + '</button>').join('') +
      '<div id="nextArea"></div></div>';
    document.getElementById('backBtn').addEventListener('click', () => renderSetMenu(set.id));
    wireQuestionTools(() => q.card, () => (q.askDefinition ? 'definition' : 'term'), () => prompt);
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
          '<div class="row" style="margin-top:10px">' + answerSpeakHtml() + '<button class="btn btn-primary" id="nextQ">' +
          (i + 1 >= questions.length ? t('seeScore') : t('nextQuestion')) + '</button></div>';
        wireAnswerSpeak(() => answerOf(q.card));
        document.getElementById('nextQ').addEventListener('click', () => { i++; answered = false; draw(); });
      })
    );
  }
  draw();
}

// ---------------- type the answer ----------------
function startType(set) {
  currentScreen = 'practice';
  const questions = shuffle(set.cards);
  let i = 0, score = 0;
  const missed = [];
  function draw() {
    if (i >= questions.length) {
      main.innerHTML =
        '<h1>' + t('done') + '</h1><p class="score-big">' + score + ' / ' + questions.length + '</p>' +
        (missed.length
          ? '<h2>' + t('reviewThese') + '</h2>' + reviewLinesHtml(missed)
          : '<p>' + t('perfect') + '</p>') +
        '<div class="row"><button class="btn btn-primary" id="againBtn">' + t('playAgain') + '</button>' +
        '<button class="btn" id="backBtn">' + t('backToSetBtn') + '</button></div>';
      document.getElementById('againBtn').addEventListener('click', () => startType(set));
      wireReviewSpeak(missed);
      document.getElementById('backBtn').addEventListener('click', () => renderSetMenu(set.id));
      return;
    }
    const c = questions[i];
    main.innerHTML =
      '<button class="btn" id="backBtn">' + t('backToSet') + '</button>' +
      '<div class="progress">' + t('questionOf', { i: i + 1, n: questions.length, s: score }) + '</div>' +
      '<div class="panel"><h2 style="margin-top:0">' + esc(c.definition) + '</h2>' +
      '<p class="muted">' + t('typePrompt') + '</p>' +
      questionToolsHtml() +
      '<label>' + t('yourAnswer') + ' <input type="text" id="typeInput" autocomplete="off"></label>' +
      '<div class="row"><button class="btn btn-primary" id="checkBtn">' + t('check') + '</button></div>' +
      '<p id="typeMsg"></p><div id="typeNext"></div></div>';
    document.getElementById('backBtn').addEventListener('click', () => renderSetMenu(set.id));
    wireQuestionTools(() => c, () => 'definition', () => c.definition);
    const input = document.getElementById('typeInput');
    input.focus();
    function check() {
      const ok = norm(input.value) === norm(c.term);
      if (ok) score++; else missed.push(c);
      document.getElementById('typeMsg').innerHTML = ok
        ? t('correct')
        : t('itWas') + '<strong>' + esc(c.term) + '</strong>.';
      document.getElementById('checkBtn').disabled = true;
      input.disabled = true;
      document.getElementById('typeNext').innerHTML =
        '<div class="row">' + answerSpeakHtml() + '<button class="btn btn-primary" id="nextQ">' +
        (i + 1 >= questions.length ? t('seeScore') : t('nextQuestion')) + '</button></div>';
      document.getElementById('nextQ').addEventListener('click', () => { i++; draw(); });
      wireAnswerSpeak(() => c.term);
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
applyLang();
(async function boot() {
  try {
    const me = await api('/api/me');
    isAdmin = me.admin;
    aiEnabled = me.aiEnabled;
    booted = true;
    aiBadge.textContent = aiEnabled ? t('aiBadgeOn') : t('aiBadgeOff');
  } catch { /* ignore */ }
  renderHome();
})();
