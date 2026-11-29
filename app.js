'use strict';

/* Mihir's Quiz Practice — static (GitHub Pages) edition.
   Everything runs in the browser: sets live in localStorage on this device,
   the admin passcode is a device lock, and photo parsing calls OpenAI
   directly with a key stored only in this browser.
   UI language: French (fixed, like Mihir's school quizzes). Card content
   is never auto-translated; a per-question button translates just the
   question, and 🔊 buttons read the question and the answer aloud.
   An AI pass can proofread the French and fill in English glosses
   (term_en / definition_en), which are kept in the data and exports. */

const LS_SETS = 'mq_sets_v1';
const LS_SEED_SEEN = 'mq_seed_seen_v1';
const LS_KEY = 'mq_openai_key';
const LS_PASS = 'mq_pass_hash';
const LS_LANG = 'mq_lang';
const AI_MODEL = 'gpt-4o';

const STRINGS = {
  en: {
    brand: "📚 Mihir's Quiz Practice",
    admin: 'Admin',
    logoutAdmin: 'Log out (admin)',
    quizSets: 'Quiz sets',
    noSets: 'No sets yet on this device. An admin can add the first one below.',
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
    keyNote: 'Photo parsing needs an OpenAI API key — you can add one in the “From photos” panel. It stays in this browser only. Paste and manual entry work without it.',
    backup: 'Backup',
    backupNote: 'Sets live in this browser. Export a backup file, or move sets to another device:',
    exportBtn: '⬇️ Export sets (JSON)',
    importBtn: '⬆️ Import sets',
    importConfirm: 'Replace the {a} set(s) on this device with the {b} set(s) in the file?',
    importBadFile: 'That file could not be read as a sets backup.',
    photosTitle: 'Photos → quiz set',
    aiKeyLabel: 'OpenAI API key (kept in this browser only)',
    aiKeySaved: '•••••••• (saved)',
    setTitleOptional: 'Set title (optional — the AI suggests one)',
    subjectOptional: 'Subject (optional)',
    subjectPlaceholder: 'e.g. Sciences humaines 8',
    photosLabel: 'Photos of the worksheet (up to 6)',
    parseBtn: 'Parse photos with AI',
    needKey: 'Add your OpenAI API key first.',
    needPhoto: 'Choose at least one photo first.',
    readingPhotos: 'Reading the photos with AI… this can take a few seconds.',
    foundCards: 'Found {n} cards. Check and fix anything, then save.',
    untitledSet: 'Untitled set',
    aiError: 'The AI service returned an error ({status}). Check the API key, then try again.',
    aiNoCards: 'The AI could not find any term/definition pairs in those photos. Try clearer photos or paste the text instead.',
    aiBadResult: 'The AI returned an unexpected result. Nothing was changed.',
    pasteTitle: 'Paste text → quiz set',
    setTitle: 'Set title',
    pasteInstructions: 'One pair per line, as “term - definition”. A line ending with “:” starts a new section.',
    pastePlaceholder: 'Sabbat - le jour de repos pour les juifs',
    readTextBtn: 'Read the text',
    noLines: 'No “term - definition” lines found. Put one pair per line.',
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
    passcodeLabel: 'Passcode',
    cancel: 'Cancel',
    setPasscodeTitle: 'Set an admin passcode',
    setPasscodeHint: 'Choose a passcode for adding and editing sets on this device. Practising is always open.',
    adminTitle: 'Admin',
    adminHint: 'Enter the admin passcode to add or edit sets. Practising is always open.',
    setPasscodeBtn: 'Set passcode',
    unlockBtn: 'Unlock',
    wrongPasscode: 'Wrong passcode.',
  },
  fr: {
    brand: '📚 Quiz de Mihir',
    admin: 'Admin',
    logoutAdmin: 'Quitter (admin)',
    quizSets: 'Ensembles de quiz',
    noSets: 'Aucun ensemble sur cet appareil pour l’instant. Un admin peut ajouter le premier ci-dessous.',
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
    keyNote: 'La lecture des photos demande une clé API OpenAI — tu peux l’ajouter dans le panneau « À partir de photos ». Elle reste dans ce navigateur seulement. Le texte collé et la saisie à la main fonctionnent sans clé.',
    backup: 'Sauvegarde',
    backupNote: 'Les ensembles vivent dans ce navigateur. Exporte un fichier de sauvegarde, ou déplace les ensembles vers un autre appareil :',
    exportBtn: '⬇️ Exporter les ensembles (JSON)',
    importBtn: '⬆️ Importer des ensembles',
    importConfirm: 'Remplacer les {a} ensemble(s) sur cet appareil par les {b} ensemble(s) du fichier?',
    importBadFile: 'Ce fichier n’a pas pu être lu comme une sauvegarde d’ensembles.',
    photosTitle: 'Photos → ensemble de quiz',
    aiKeyLabel: 'Clé API OpenAI (gardée dans ce navigateur seulement)',
    aiKeySaved: '•••••••• (enregistrée)',
    setTitleOptional: 'Titre de l’ensemble (optionnel — l’IA en suggère un)',
    subjectOptional: 'Matière (optionnel)',
    subjectPlaceholder: 'ex. Sciences humaines 8',
    photosLabel: 'Photos de la feuille de travail (jusqu’à 6)',
    parseBtn: 'Lire les photos avec l’IA',
    needKey: 'Ajoute d’abord ta clé API OpenAI.',
    needPhoto: 'Choisis d’abord au moins une photo.',
    readingPhotos: 'Lecture des photos avec l’IA… ça peut prendre quelques secondes.',
    foundCards: '{n} cartes trouvées. Vérifie et corrige au besoin, puis enregistre.',
    untitledSet: 'Ensemble sans titre',
    aiError: 'Le service d’IA a retourné une erreur ({status}). Vérifie la clé API, puis réessaie.',
    aiNoCards: 'L’IA n’a trouvé aucune paire terme/définition dans ces photos. Essaie des photos plus nettes ou colle le texte.',
    aiBadResult: 'L’IA a retourné un résultat inattendu. Rien n’a été changé.',
    pasteTitle: 'Texte → ensemble de quiz',
    setTitle: 'Titre de l’ensemble',
    pasteInstructions: 'Une paire par ligne, comme « terme - définition ». Une ligne qui se termine par « : » commence une nouvelle section.',
    pastePlaceholder: 'Sabbat - le jour de repos pour les juifs',
    readTextBtn: 'Lire le texte',
    noLines: 'Aucune ligne « terme - définition » trouvée. Mets une paire par ligne.',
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
    passcodeLabel: 'Code',
    cancel: 'Annuler',
    setPasscodeTitle: 'Choisir un code admin',
    setPasscodeHint: 'Choisis un code pour ajouter et modifier les ensembles sur cet appareil. La pratique est toujours ouverte.',
    adminTitle: 'Admin',
    adminHint: 'Entre le code admin pour ajouter ou modifier des ensembles. La pratique est toujours ouverte.',
    setPasscodeBtn: 'Enregistrer le code',
    unlockBtn: 'Déverrouiller',
    wrongPasscode: 'Mauvais code.',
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
let isAdmin = false;
let sets = loadSets();
let currentScreen = 'home';
let currentSetId = null;

function loadSets() {
  const seedSets = JSON.parse(JSON.stringify(window.SEED_SETS || []));
  let stored = null;
  try {
    const raw = localStorage.getItem(LS_SETS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) stored = parsed;
    }
  } catch { /* fall through to seed */ }
  if (!stored) {
    localStorage.setItem(LS_SETS, JSON.stringify(seedSets));
    localStorage.setItem(LS_SEED_SEEN, JSON.stringify(seedSets.map((s) => s.id)));
    return seedSets;
  }
  /* Merge in brand-new starter sets (by id) exactly once, so an app update
     can add a set to existing devices without touching their own sets —
     and a starter set the user deleted stays deleted. */
  let seen = [];
  try {
    const parsedSeen = JSON.parse(localStorage.getItem(LS_SEED_SEEN) || '[]');
    if (Array.isArray(parsedSeen)) seen = parsedSeen;
  } catch { /* start fresh */ }
  let changed = false;
  for (const seedSet of seedSets) {
    if (!seedSet.id || seen.includes(seedSet.id)) continue;
    seen.push(seedSet.id);
    const existing = stored.find((s) => s.id === seedSet.id) ||
      stored.find((s) => !s.id && s.title === seedSet.title);
    if (existing) {
      if (!existing.id) { existing.id = seedSet.id; changed = true; }
    } else {
      stored.push(seedSet);
      changed = true;
    }
  }
  localStorage.setItem(LS_SEED_SEEN, JSON.stringify(seen));
  if (changed) localStorage.setItem(LS_SETS, JSON.stringify(stored));
  return stored;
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
function blankCard(c) {
  return {
    term: String(c.term || ''),
    definition: String(c.definition || ''),
    section: String(c.section || ''),
    term_en: String(c.term_en || ''),
    definition_en: String(c.definition_en || ''),
  };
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
  const key = localStorage.getItem(LS_KEY);
  if (!key) throw new Error(t('needKey'));
  const parsed = await aiJson(key,
    'Translate this French school flashcard into English. Keep names and technical terms accurate. ' +
    'Reply with JSON only: {"term_en":"...","definition_en":"..."}\n' +
    'Terme: ' + card.term + '\nDéfinition: ' + card.definition);
  return { term_en: String(parsed.term_en || '').trim(), definition_en: String(parsed.definition_en || '').trim() };
}

// ---------------- language ----------------
function applyLang() {
  document.documentElement.lang = lang;
  document.getElementById('brandHome').textContent = t('brand');
  adminBtn.textContent = isAdmin ? t('logoutAdmin') : t('admin');
  document.getElementById('passLabel').textContent = t('passcodeLabel');
  document.getElementById('passCancel').textContent = t('cancel');
}

// ---------------- AI helpers ----------------
async function aiJson(key, content) {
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
  if (!resp.ok) throw new Error(t('aiError', { status: resp.status }));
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

async function checkFrenchWithAI(key, cards) {
  const payload = cards.map((c) => ({ term: c.term, definition: c.definition, section: c.section || '' }));
  const parsed = await aiJson(key, CHECK_PROMPT + '\n\nCards (JSON):\n' + JSON.stringify(payload));
  const out = Array.isArray(parsed.cards) ? parsed.cards : [];
  if (out.length !== payload.length) throw new Error(t('aiBadResult'));
  return out.map((c, i) => ({
    term: String(c.term || payload[i].term),
    definition: String(c.definition || payload[i].definition),
    section: String(c.section || payload[i].section),
    term_en: String(c.term_en || ''),
    definition_en: String(c.definition_en || ''),
    _changed: Boolean(c.changed),
  }));
}

/* The French-check pass used by the review table and the set menu. */
async function aiCheck(cards) {
  const key = localStorage.getItem(LS_KEY);
  if (!key) throw new Error(t('needKey'));
  return checkFrenchWithAI(key, cards);
}

// ---------------- home ----------------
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
function renderHome() {
  currentScreen = 'home';
  currentSetId = null;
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
  const hasKey = Boolean(localStorage.getItem(LS_KEY));
  return (
    '<div class="panel"><h2>' + t('addNewSet') + '</h2>' +
    '<div class="row">' +
    '<button class="btn btn-primary" id="addPhotosBtn">' + t('fromPhotos') + '</button>' +
    '<button class="btn" id="addPasteBtn">' + t('pasteTextBtn') + '</button>' +
    '<button class="btn" id="addManualBtn">' + t('typeManuallyBtn') + '</button>' +
    '</div>' +
    '<p class="muted">' + t('photosHint') + '</p>' +
    (hasKey ? '' : '<p class="muted">' + t('keyNote') + '</p>') +
    '<h2>' + t('backup') + '</h2><p class="muted">' + t('backupNote') + '</p>' +
    '<div class="row"><button class="btn" id="exportBtn">' + t('exportBtn') + '</button>' +
    '<label class="btn" style="margin:0">' + t('importBtn') + '<input type="file" id="importFile" accept="application/json" hidden></label></div>' +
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
      if (!confirm(t('importConfirm', { a: sets.length, b: imported.length }))) return;
      sets = imported;
      saveSets();
      renderHome();
    } catch {
      alert(t('importBadFile'));
    }
  });
  document.getElementById('addPhotosBtn').addEventListener('click', () => {
    const hasKey = Boolean(localStorage.getItem(LS_KEY));
    work.innerHTML =
      '<h2>' + t('photosTitle') + '</h2>' +
      '<label>' + t('aiKeyLabel') + ' <input type="password" id="aiKey" placeholder="' + (hasKey ? t('aiKeySaved') : 'sk-…') + '"></label>' +
      '<label>' + t('setTitleOptional') + ' <input type="text" id="photoTitle"></label>' +
      '<label>' + t('subjectOptional') + ' <input type="text" id="photoSubject" placeholder="' + t('subjectPlaceholder') + '"></label>' +
      '<label>' + t('photosLabel') + ' <input type="file" id="photoFiles" accept="image/*" multiple></label>' +
      '<div class="row"><button class="btn btn-primary" id="parseBtn">' + t('parseBtn') + '</button></div>' +
      '<p id="parseMsg" class="muted"></p><div id="reviewArea"></div>';
    document.getElementById('parseBtn').addEventListener('click', async () => {
      const msg = document.getElementById('parseMsg');
      const keyInput = document.getElementById('aiKey').value.trim();
      if (keyInput) localStorage.setItem(LS_KEY, keyInput);
      const key = localStorage.getItem(LS_KEY);
      if (!key) { msg.textContent = t('needKey'); return; }
      const files = document.getElementById('photoFiles').files;
      if (!files.length) { msg.textContent = t('needPhoto'); return; }
      msg.textContent = t('readingPhotos');
      try {
        const result = await parsePhotosWithAI(key, files);
        const titleInput = document.getElementById('photoTitle');
        if (!titleInput.value && result.title) titleInput.value = result.title;
        msg.textContent = t('foundCards', { n: result.cards.length });
        renderReview(document.getElementById('reviewArea'), result.cards, (cards) => {
          const set = {
            id: uid(),
            createdAt: new Date().toISOString(),
            title: titleInput.value || result.title || t('untitledSet'),
            subject: document.getElementById('photoSubject').value.trim(),
            cards,
          };
          sets.unshift(set);
          saveSets();
          renderSetMenu(set.id);
        }, { check: aiCheck });
      } catch (err) {
        msg.textContent = err.message;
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
    document.getElementById('pasteParseBtn').addEventListener('click', () => {
      const msg = document.getElementById('pasteMsg');
      const cards = parseTextLines(document.getElementById('pasteText').value);
      if (!cards.length) { msg.textContent = t('noLines'); return; }
      msg.textContent = t('foundCards', { n: cards.length });
      renderReview(document.getElementById('reviewArea'), cards, (clean) => {
        const set = {
          id: uid(),
          createdAt: new Date().toISOString(),
          title: document.getElementById('pasteTitle').value.trim() || t('untitledSet'),
          subject: document.getElementById('pasteSubject').value.trim(),
          cards: clean,
        };
        sets.unshift(set);
        saveSets();
        renderSetMenu(set.id);
      }, { check: aiCheck });
    });
  });
  document.getElementById('addManualBtn').addEventListener('click', () => {
    work.innerHTML =
      '<h2>' + t('manualTitle') + '</h2>' +
      '<label>' + t('setTitle') + ' <input type="text" id="manualTitle"></label>' +
      '<label>' + t('subjectOptional') + ' <input type="text" id="manualSubject"></label>' +
      '<div id="reviewArea"></div>';
    renderReview(document.getElementById('reviewArea'), [{ term: '', definition: '', section: '' }], (cards) => {
      const set = {
        id: uid(),
        createdAt: new Date().toISOString(),
        title: document.getElementById('manualTitle').value.trim() || t('untitledSet'),
        subject: document.getElementById('manualSubject').value.trim(),
        cards,
      };
      sets.unshift(set);
      saveSets();
      renderSetMenu(set.id);
    }, { check: aiCheck });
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
    if (m) cards.push({ term: m[1].trim(), definition: m[2].trim(), section, term_en: '', definition_en: '' });
  }
  return cards;
}

const PARSE_PROMPT = `You are given one or more photos of a student's worksheet or notes page.
Extract every vocabulary term and its definition exactly as written on the page, keeping the original language (usually French) and the original spelling/accents as much as possible.
Pages often group terms under section headings (for example "Vocabulaire Judaïsme :"). Put the heading text (without the trailing colon) in each card's "section" field; use "" when there is no heading.
Ignore handwriting in margins, page furniture, and text showing through from the back of the page.
Also extract any general question-and-answer pairs if the page is written that way (question as "term", answer as "definition").
Also add "term_en" and "definition_en": faithful English translations of each term and definition.
Respond with JSON only, in exactly this shape:
{"title": "a short title for the set, from the page heading if there is one", "cards": [{"term": "...", "definition": "...", "section": "...", "term_en": "...", "definition_en": "..."}]}`;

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
  const parsed = await aiJson(key, content);
  const cards = (Array.isArray(parsed.cards) ? parsed.cards : [])
    .map((c) => ({
      term: String(c.term || '').trim(),
      definition: String(c.definition || '').trim(),
      section: String(c.section || '').trim(),
      term_en: String(c.term_en || '').trim(),
      definition_en: String(c.definition_en || '').trim(),
    }))
    .filter((c) => c.term && c.definition);
  if (!cards.length) throw new Error(t('aiNoCards'));
  return { title: String(parsed.title || '').trim(), cards };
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
    document.getElementById('rvSave').addEventListener('click', () => {
      const clean = rows.map(blankCard).filter((c) => c.term.trim() && c.definition.trim());
      if (!clean.length) { alert(t('needOneCard')); return; }
      onSave(clean);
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
    const saveEdited = (cards) => {
      set.cards = cards;
      saveSets();
      renderSetMenu(set.id);
    };
    document.getElementById('deleteSetBtn').addEventListener('click', () => {
      if (!confirm(t('deleteConfirm', { title: set.title }))) return;
      const sub = subjectOf(set);
      sets = sets.filter((s) => s.id !== set.id);
      saveSets();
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
  document.getElementById('passTitle').textContent = setting ? t('setPasscodeTitle') : t('adminTitle');
  document.getElementById('passHint').textContent = setting ? t('setPasscodeHint') : t('adminHint');
  document.getElementById('passSubmit').textContent = setting ? t('setPasscodeBtn') : t('unlockBtn');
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
    document.getElementById('passError').textContent = t('wrongPasscode');
  }
});
document.getElementById('brandHome').addEventListener('click', renderHome);

applyLang();
renderHome();
