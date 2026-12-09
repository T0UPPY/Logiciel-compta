"use strict";
/* ============================================================================
   Ma Compta — version iPhone.
   Lit et écrit le même fichier chiffré que le logiciel PC, directement dans
   Dropbox. Les calculs (soldes, prêts, catégories…) viennent de core.js, copie
   exacte de ceux du PC : les deux affichent donc les mêmes chiffres.
   ========================================================================== */
const $ = s => document.querySelector(s);
const ICO = {
  home: '<path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  wallet: '<path d="M20 12V8H6a2 2 0 0 1 0-4h12v4"/><path d="M4 6v12a2 2 0 0 0 2 2h14v-4"/><path d="M18 12a2 2 0 0 0 0 4h4v-4z"/>',
  more: '<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>',
  eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
  eyeoff: '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19M1 1l22 22"/>',
  refresh: '<path d="M23 4v6h-6M1 20v-6h6"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>',
  arrowIn: '<path d="M17 7L7 17M7 9v8h8"/>', arrowOut: '<path d="M7 17L17 7M9 7h8v8"/>',
  transfer: '<path d="M17 1l4 4-4 4M3 11V9a4 4 0 0 1 4-4h14M7 23l-4-4 4-4M21 13v2a4 4 0 0 1-4 4H3"/>',
  send: '<path d="M22 2L11 13M22 2l-7 20-4-9-9-4z"/>',
  loan: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>',
  pie: '<path d="M21.2 15.9A10 10 0 1 1 8 2.8"/><path d="M22 12A10 10 0 0 0 12 2v10z"/>',
  bank: '<path d="M3 21h18M3 10h18M5 6l7-3 7 3M5 10v11M19 10v11M9 14v3M12 14v3M15 14v3"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  sliders: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
  folder: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  clip: '<path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/>',
  copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  share: '<path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8M16 6l-4-4-4 4M12 2v13"/>',
  chevron: '<path d="M9 18l6-6-6-6"/>',
  x: '<path d="M18 6L6 18M6 6l12 12"/>'
};
const ico = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICO[n] || ""}</svg>`;

/* ---------------------------------------------------------------- réglages */
const PREFS_KEY = "ma-compta-reglages", CACHE_KEY = "ma-compta-cache", PENDING_KEY = "ma-compta-attente";
const prefs = Object.assign({ theme: "auto", lockMin: 5, privacy: false }, (() => { try { return JSON.parse(localStorage.getItem(PREFS_KEY) || "{}"); } catch { return {}; } })());
const savePrefs = () => { try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch {} };
function applyTheme() {
  const dark = prefs.theme === "dark" || (prefs.theme === "auto" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  document.body.classList.toggle("privacy", !!prefs.privacy);
}
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", applyTheme);

/* ------------------------------------------------------------ état / session */
const S = {
  header: null,     // en-tête du fichier chiffré (sel, clé enveloppée…) tel que lu sur Dropbox
  plain: false,     // fichier non protégé par mot de passe
  dek: null,        // clé de données, uniquement en mémoire
  rev: null,        // version Dropbox du fichier qu'on a lu
  readOnly: false, pending: [], busy: false, offline: false,
  tab: "home", month: thisMonth(), filter: { q: "", type: "", acc: "" }, hiddenAt: 0, lastTouch: Date.now()
};
const dataDir = () => Dropbox.filePath.replace(/\/[^/]*$/, "");
const enc = new TextEncoder(), dec = new TextDecoder();

function toast(msg) {
  const t = $("#toast"); t.textContent = msg; t.classList.add("show");
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove("show"), 2600);
}
const accountsFor = kinds => state.comptes.filter(c => kinds.includes(c.type));
// logo choisi sur le PC (Mes banques), sinon pastille avec les initiales
function bankLogo(name) {
  const b = state && state.banques && state.banques[String(name || "").trim().toLowerCase()];
  return b && typeof b.logo === "string" && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(b.logo) ? b.logo : "";
}
const bankBadge = (name, sm) => { const l = bankLogo(name);
  return l ? `<span class="bank-badge logo${sm ? " sm" : ""}"><img src="${l}" alt=""></span>` : `<span class="bank-badge${sm ? " sm" : ""}" style="background:${bankColor(name)}">${esc(bankInitials(name))}</span>`; };

/* ================================================================ stockage
   Une copie chiffrée du fichier reste sur le téléphone pour pouvoir ouvrir la
   compta sans réseau. Les opérations saisies hors connexion sont gardées,
   chiffrées elles aussi, et envoyées dès que Dropbox répond.               */
function cacheWrite(text, rev) { try { localStorage.setItem(CACHE_KEY, JSON.stringify({ path: Dropbox.filePath, rev, text })); } catch {} }
function cacheRead() { try { const c = JSON.parse(localStorage.getItem(CACHE_KEY) || "null"); return c && c.path === Dropbox.filePath ? c : null; } catch { return null; } }
async function pendingSave() {
  try {
    if (!S.pending.length) return localStorage.removeItem(PENDING_KEY);
    const box = S.plain ? { clair: S.pending } : await Coffre.encryptData(S.header, S.dek, S.pending);
    localStorage.setItem(PENDING_KEY, JSON.stringify({ path: Dropbox.filePath, box }));
  } catch {}
}
async function pendingLoad() {
  try {
    const p = JSON.parse(localStorage.getItem(PENDING_KEY) || "null");
    if (!p || p.path !== Dropbox.filePath) return [];
    return p.box.clair || await Coffre.decryptData(p.box, S.dek);
  } catch { return []; }
}

/* ===================================================== lecture / écriture
   Chaque modification est une petite « opération » (ajout, modification ou
   suppression d'une écriture, ajout d'un document). Pour enregistrer, on relit
   toujours la dernière version du fichier, on y rejoue nos opérations puis on
   l'envoie en précisant la version lue : si le PC a écrit entre-temps, Dropbox
   refuse et on recommence. Rien n'est jamais écrasé.                       */
function applyOp(s, op) {
  if (op.k === "tx") { const i = s.transactions.findIndex(t => t.id === op.tx.id); if (i >= 0) s.transactions[i] = { ...s.transactions[i], ...op.tx }; else s.transactions.push(op.tx); }
  else if (op.k === "del") { s.transactions = s.transactions.filter(t => t.id !== op.id); for (const d of s.documents) if (d.transactionId === op.id) d.transactionId = null; }
  else if (op.k === "doc") { if (!s.documents.some(d => d.id === op.doc.id)) s.documents.push(op.doc); }
  return s;
}
async function decodeFile(text) {
  const obj = JSON.parse(text);
  if (Coffre.isEncrypted(obj)) {
    if (!S.dek) throw Object.assign(new Error("locked"), { locked: true, obj });
    return { header: obj, raw: await Coffre.decryptData(obj, S.dek), plain: false };
  }
  if (!Array.isArray(obj.transactions)) throw new Error("Ce fichier n'est pas un fichier de compta.");
  return { header: null, raw: obj, plain: true };
}
async function encodeFile(data) {
  return S.plain ? JSON.stringify(data, null, 2) : JSON.stringify(await Coffre.encryptData(S.header, S.dek, data));
}
function adopt(raw, header, plain) {
  S.header = header; S.plain = plain;
  S.readOnly = num(raw.version) > DATA_VERSION;
  let s = migrate(raw);
  for (const op of S.pending) s = applyOp(s, op);
  state = s; txVersion++;
}
async function fetchLatest() {
  const { bytes, rev } = await Dropbox.download(Dropbox.filePath);
  const text = dec.decode(bytes);
  const d = await decodeFile(text);
  cacheWrite(text, rev);
  return { ...d, rev, text };
}
// Recharge depuis Dropbox (au démarrage, au retour dans l'appli, toutes les 30 s si changé)
async function reload(quiet) {
  const d = await fetchLatest();
  S.rev = d.rev; adopt(d.raw, d.header, d.plain); setOffline(false);
  render();
  if (S.pending.length) flush();
  if (!quiet) toast("Compta à jour");
}
async function flush() {
  if (S.busy || !S.pending.length || S.readOnly) return;
  S.busy = true; spin(true);
  try {
    for (let attempt = 0; attempt < 4; attempt++) {
      const d = await fetchLatest();
      if (num(d.raw.version) > DATA_VERSION) { S.readOnly = true; render(); toast("Le fichier vient d'une version plus récente : mets à jour l'appli"); return; }
      let s = migrate(d.raw); const sent = S.pending.slice();
      for (const op of sent) s = applyOp(s, op);
      S.header = d.header; S.plain = d.plain;
      const text = await encodeFile(s);
      const r = await Dropbox.upload(Dropbox.filePath, enc.encode(text), d.rev);
      if (r.conflict) continue;              // le PC vient d'écrire : on relit et on rejoue
      S.rev = r.rev; cacheWrite(text, r.rev);
      S.pending = S.pending.slice(sent.length); await pendingSave();
      state = s; for (const op of S.pending) state = applyOp(state, op); txVersion++;
      setOffline(false); render();
      return;
    }
    toast("Le fichier change trop souvent, nouvel essai dans un instant");
  } catch (e) {
    if (e.code === "auth") return gateConnect("La connexion à Dropbox a expiré. Reconnecte-toi.");
    setOffline(true);
  } finally { S.busy = false; spin(false); }
}
async function commit(op) {
  if (S.readOnly) { toast("Lecture seule : ce fichier vient d'une version plus récente"); return false; }
  S.pending.push(op); state = applyOp(state, op); txVersion++;
  await pendingSave(); render(); flush();
  return true;
}
function setOffline(on) {
  S.offline = on;
  const b = $("#offline-banner");
  b.hidden = !on && !S.readOnly;
  b.textContent = S.readOnly ? "Lecture seule : ce fichier a été enregistré par une version plus récente du logiciel." :
    `Pas de connexion à Dropbox. ${S.pending.length ? `${S.pending.length} modification${S.pending.length > 1 ? "s" : ""} en attente, envoi${S.pending.length > 1 ? "s" : ""} automatique${S.pending.length > 1 ? "s" : ""} dès le retour du réseau.` : "Tu vois la dernière version enregistrée sur ce téléphone."}`;
}
const spin = on => $("#sync-btn").classList.toggle("spin", on);

/* ============================================================ écrans de départ */
const gate = html => { $("#app").hidden = true; closeSheet(); const g = $("#gate"); g.hidden = false; g.innerHTML = `<div class="gate-card"><img class="gate-logo" src="icons/icon-192.png" alt="">${html}</div>`; };

function gateConnect(msg) {
  gate(`<h1>Relier ta Dropbox</h1>
    <p>L'appli lit le même fichier que ton PC, directement dans ta Dropbox. Il faut d'abord une « clé d'application » Dropbox (le guide explique comment la créer, une seule fois).</p>
    <ol class="steps"><li>Dans ton appli Dropbox (site développeur), ajoute cette adresse de retour :<br><b class="iban" style="word-break:break-all">${esc(Dropbox.redirectUri())}</b></li><li>Colle la clé d'application ci-dessous.</li></ol>
    <label class="field"><span>Clé d'application (App key)</span><input id="g-key" autocapitalize="off" autocomplete="off" spellcheck="false" value="${esc(Dropbox.appKey)}"></label>
    <div class="err" id="g-err">${esc(msg || "")}</div>
    <button class="btn primary block" id="g-go">Se connecter à Dropbox</button>`);
  $("#g-go").onclick = () => {
    const k = $("#g-key").value.trim();
    if (!/^[a-z0-9]{8,32}$/i.test(k)) { $("#g-err").textContent = "Cette clé ne ressemble pas à une clé Dropbox (lettres et chiffres)."; return; }
    Dropbox.startLogin(k);
  };
}

async function gatePickFile() {
  gate(`<h1>Choisir ta compta</h1><p>Fichiers « ma-compta » trouvés dans ta Dropbox :</p><div class="file-pick" id="g-files"><div class="empty">Recherche…</div></div>
    <label class="field"><span>Ou chemin exact du fichier</span><input id="g-path" placeholder="/Compta/ma-compta.json" autocapitalize="off" spellcheck="false"></label>
    <div class="err" id="g-err"></div><button class="btn block" id="g-open">Ouvrir ce chemin</button>
    <div class="links"><button class="link" id="g-logout">Changer de compte Dropbox</button></div>`);
  $("#g-logout").onclick = () => { Dropbox.logout(); gateConnect(); };
  const choose = async p => {
    Dropbox.setFilePath(p); $("#g-err").textContent = "";
    try { await openFile(); } catch (e) { Dropbox.setFilePath(""); $("#g-err").textContent = e.message; }
  };
  $("#g-open").onclick = () => { let p = $("#g-path").value.trim(); if (!p) return; if (!p.startsWith("/")) p = "/" + p; choose(p); };
  try {
    const files = await Dropbox.findComptaFiles();
    $("#g-files").innerHTML = files.length ? files.map(f => `<button data-p="${esc(f.path)}"><b>${esc(f.path)}</b><small>Modifié le ${new Date(f.modified).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}</small></button>`).join("")
      : `<div class="empty">Aucun fichier trouvé. Vérifie que Dropbox a fini de synchroniser sur ton PC, ou saisis le chemin.</div>`;
    $("#g-files").querySelectorAll("button").forEach(b => b.onclick = () => choose(b.dataset.p));
  } catch (e) {
    if (e.code === "auth") return gateConnect("Connexion Dropbox expirée.");
    $("#g-files").innerHTML = `<div class="empty">Recherche impossible : ${esc(e.message)}</div>`;
  }
}

// Ouvre le fichier choisi : Dropbox d'abord, sinon la copie gardée sur le téléphone
async function openFile() {
  let text, rev, fromCache = false;
  try { const r = await Dropbox.download(Dropbox.filePath); text = dec.decode(r.bytes); rev = r.rev; cacheWrite(text, rev); }
  catch (e) {
    if (e.code === "auth") return gateConnect("Connexion Dropbox expirée.");
    if (e.notFound) throw new Error("Fichier introuvable dans Dropbox.");
    const c = cacheRead(); if (!c) throw new Error("Pas de connexion, et aucune copie de ta compta sur ce téléphone pour l'instant.");
    text = c.text; rev = c.rev; fromCache = true;
  }
  let obj; try { obj = JSON.parse(text); } catch { throw new Error("Ce fichier n'est pas un fichier de compta valide."); }
  S.rev = rev;
  if (Coffre.isEncrypted(obj)) return gateUnlock(obj, fromCache);
  if (!Array.isArray(obj.transactions)) throw new Error("Ce fichier n'est pas un fichier de compta valide.");
  S.dek = null; S.pending = await pendingLoad();
  adopt(obj, null, true); startApp(fromCache);
}

function gateUnlock(obj, fromCache, mode = "pwd") {
  const name = Dropbox.filePath.split("/").pop().replace(/\.json$/i, "");
  gate(mode === "pwd" ? `<h1>Déverrouiller</h1><p>${esc(name)} est protégée. Entre ton mot de passe (le même que sur le PC).</p>
      <form id="g-form"><label class="field"><span>Mot de passe</span><input id="g-pwd" type="password" autocomplete="current-password" enterkeyhint="go"></label>
      <div class="err" id="g-err"></div><button class="btn primary block" id="g-go">Déverrouiller</button></form>
      <div class="links"><button class="link" id="g-reco">Mot de passe oublié ?</button><button class="link" id="g-other">Autre fichier</button></div>`
    : `<h1>Clé de secours</h1><p>Saisis la clé de secours de 30 caractères notée à la création de ta compta.</p>
      <form id="g-form"><label class="field"><span>Clé de secours</span><input id="g-pwd" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="XXXXX-XXXXX-XXXXX-XXXXX-XXXXX-XXXXX"></label>
      <div class="err" id="g-err"></div><button class="btn primary block" id="g-go">Déverrouiller</button></form>
      <p class="muted" style="margin-top:12px;font-size:13.5px">Pour choisir un nouveau mot de passe, ouvre ensuite la compta sur ton PC (Paramètres → Sécurité).</p>
      <div class="links"><button class="link" id="g-reco">Revenir au mot de passe</button></div>`);
  if (!fromCache || mode !== "pwd") setTimeout(() => $("#g-pwd") && $("#g-pwd").focus(), 50);
  $("#g-reco").onclick = () => gateUnlock(obj, fromCache, mode === "pwd" ? "reco" : "pwd");
  if ($("#g-other")) $("#g-other").onclick = () => { Dropbox.setFilePath(""); gatePickFile(); };
  $("#g-form").onsubmit = async ev => {
    ev.preventDefault();
    const v = $("#g-pwd").value; if (!v) return;
    const btn = $("#g-go"); btn.disabled = true; btn.textContent = "Vérification…"; $("#g-err").textContent = "";
    await new Promise(r => setTimeout(r, 30));
    let dek = null;
    try { dek = mode === "pwd" ? await Coffre.unlockWithPassword(obj, v) : await Coffre.unlockWithRecovery(obj, v); }
    catch (e) { $("#g-err").textContent = "Le téléphone n'a pas assez de mémoire libre : ferme quelques applis et réessaie."; }
    btn.disabled = false; btn.textContent = "Déverrouiller";
    if (!dek) {
      if (!$("#g-err").textContent) $("#g-err").textContent = mode === "pwd" ? "Mot de passe incorrect." : "Clé de secours incorrecte.";
      $(".gate-card").classList.remove("shake"); void $(".gate-card").offsetWidth; $(".gate-card").classList.add("shake");
      return;
    }
    S.dek = dek;
    try {
      const raw = await Coffre.decryptData(obj, dek);
      S.pending = await pendingLoad();
      adopt(raw, obj, false); startApp(fromCache);
    } catch { S.dek = null; $("#g-err").textContent = "Le fichier semble endommagé. Ouvre-le sur le PC pour restaurer une sauvegarde."; }
  };
}

function lock(reason) {
  if (S.plain) { toast("Cette compta n'a pas de mot de passe : protège-la depuis le PC"); return; }
  if (!S.dek) return;
  const c = cacheRead();
  S.dek = null; state = null; S.pending = []; txVersion++;
  closeSheet();
  let obj = null; try { obj = c && JSON.parse(c.text); } catch {}
  if (obj && Coffre.isEncrypted(obj)) { gateUnlock(obj, true); if (reason) toast(reason); }
  else openFile().catch(e => gatePickFile().then(() => toast(e.message)));
}

/* ============================================================== application */
function startApp(fromCache) {
  $("#gate").hidden = true; $("#app").hidden = false;
  S.lastTouch = Date.now();
  setOffline(fromCache);
  render();
  if (fromCache) reload(true).catch(() => {});
  else if (S.pending.length) flush();
}
function render() {
  if (!state) return;
  const h = new Date().getHours();
  $("#tb-hello").textContent = h < 5 || h >= 18 ? "Bonsoir" : "Bonjour";
  $("#tb-title").textContent = S.tab === "home" ? "Ma Compta" : { ops: "Opérations", accounts: "Comptes", more: "Plus" }[S.tab];
  $("#privacy-btn").innerHTML = ico(prefs.privacy ? "eyeoff" : "eye");
  setOffline(S.offline);
  ({ home: renderHome, ops: renderOps, accounts: renderAccounts, more: renderMore })[S.tab]();
}
function showTab(t) {
  S.tab = t;
  for (const id of ["home", "ops", "accounts", "more"]) $("#tab-" + id).hidden = id !== t;
  document.querySelectorAll(".tabbar [data-tab]").forEach(b => b.classList.toggle("on", b.dataset.tab === t));
  render(); scrollTo(0, 0);
}
const monthNav = id => `<div class="month-nav"><button data-m="-1" aria-label="Mois précédent">‹</button><b>${monthLong(S.month)}</b><button data-m="1" aria-label="Mois suivant">›</button></div>`;
function bindMonthNav(root) { root.querySelectorAll("[data-m]").forEach(b => b.onclick = () => { S.month = addMonths(S.month, +b.dataset.m); render(); }); }

/* ---------- une ligne d'opération ---------- */
function opRow(t) {
  const tr = t.type === "transfert", acc = accById(t.compteId), dest = tr ? accById(t.compteDestId) : null;
  const kind = t.auto ? (t.type === "revenu" ? "in" : "loan") : tr ? "tr" : t.type === "externe" ? "ext" : t.type === "revenu" ? "in" : "out";
  const icon = t.auto ? "loan" : tr ? "transfer" : t.type === "externe" ? "send" : t.type === "revenu" ? "arrowIn" : "arrowOut";
  const title = t.description || (tr ? "Virement interne" : t.type === "externe" ? (t.beneficiaire ? "Virement à " + t.beneficiaire : "Virement externe") : t.categorie);
  const sub = tr ? `${acc ? acc.nom : "?"} → ${dest ? dest.nom : "?"}` : [t.categorie, acc && acc.nom].filter(Boolean).join(" · ");
  const sign = tr ? "" : t.type === "revenu" ? "+" : "−", cls = tr ? "" : t.type === "revenu" ? "pos" : "neg";
  return `<button class="op" data-tx="${esc(t.id)}"><span class="op-ico ${kind}">${ico(icon)}</span>
    <span class="t"><b>${esc(title)}${t.auto ? '<span class="tag-auto">auto</span>' : ""}</b><small>${esc(sub)}</small></span>
    <span class="v money ${cls}">${sign}${eur(t.montant)}</span></button>`;
}
const bindOps = root => root.querySelectorAll("[data-tx]").forEach(b => b.onclick = () => { const t = allTx().find(x => x.id === b.dataset.tx); if (t) t.auto ? sheetAuto(t) : sheetTx(t); });
const byDateDesc = (a, b) => b.date.localeCompare(a.date) || String(b.id).localeCompare(String(a.id));

/* ---------- Accueil ---------- */
function renderHome() {
  const el = $("#tab-home"), tx = allTx(), m = S.month, prevM = addMonths(m, -1);
  const list = tx.filter(t => t.date.startsWith(m)), cur = sums(list), prev = sums(tx.filter(t => t.date.startsWith(prevM)));
  const last6 = Array.from({ length: 6 }, (_, i) => sums(tx.filter(t => t.date.startsWith(addMonths(m, i - 5)))));
  const ref = m < thisMonth() ? addDays(addMonths(m, 1) + "-01", -1) : today();
  const bal = balanceAt(ref), balPrev = balanceAt(addMonthsDate(ref, -1)), pat = patrimoine();
  const dBal = bal != null && balPrev != null ? bal - balPrev : null;
  const br = catBreakdown(list, "depense", 5);
  const recent = tx.filter(t => t.date <= today()).sort(byDateDesc).slice(0, 6);
  el.innerHTML = `${monthNav()}
    <div class="hero">
      <small>${ref === today() ? "Solde actuel" : "Solde au " + fmtDate(ref)}</small>
      <div class="v money">${bal == null ? "–" : eur(bal)}</div>
      <div class="spark-wrap">${sparkLine(Array.from({ length: 31 }, (_, i) => balanceAt(addDays(ref, i - 30))), "var(--hero-spark)", 110, 40)}</div>
      <div class="foot">${!state.comptes.length ? "Ajoute tes comptes depuis le PC pour suivre ton solde" : dBal == null ? "" : `<span class="chip">${dBal >= 0 ? "↗ +" : "↘ −"}<span class="money">${eur(Math.abs(dBal))}</span></span>vs il y a un mois`}</div>
      ${pat.dettes > 0 ? `<div class="debt">Crédits déduits : <span class="money">${eur(pat.net)}</span></div>` : ""}
    </div>
    <div class="duo">
      <div class="card mini"><div class="t"><span class="ico-dot in">${ico("arrowIn")}</span>Entrées</div><div class="v money">${eur(cur.rev)}</div>
        <div class="row-sp">${chip(cur.rev, prev.rev, false) || '<span class="chip">–</span>'}${sparkBars(last6.map(x => x.rev), "var(--in)", 54, 26)}</div></div>
      <div class="card mini"><div class="t"><span class="ico-dot out">${ico("arrowOut")}</span>Sorties</div><div class="v money">${eur(cur.dep)}</div>
        <div class="row-sp">${chip(cur.dep, prev.dep, true) || '<span class="chip">–</span>'}${sparkBars(last6.map(x => x.dep), "var(--out)", 54, 26)}</div></div>
    </div>
    <div class="section-head"><h2>Où part ton argent</h2>${br.total ? '<button class="link" id="h-cats">Tout voir</button>' : ""}</div>
    <div class="card">${!br.total ? `<div class="empty">Aucune dépense en ${monthLong(m).toLowerCase()}</div>` :
      `<div class="donut-row">${donut(br.parts, br.total, 128, 18, `<b class="money">${eur0(br.total)}</b><small>de sorties</small>`)}
       <ul class="legend">${br.parts.map(x => `<li><i style="background:${x.color}"></i><span class="n">${esc(x.name)}</span><b>${pct(x.v, br.total)} %</b></li>`).join("")}</ul></div>`}</div>
    <div class="section-head"><h2>Dernières opérations</h2>${recent.length ? '<button class="link" id="h-all">Tout voir</button>' : ""}</div>
    ${recent.length ? `<div class="ops">${recent.map(opRow).join("")}</div>` : `<div class="card empty">Aucune opération pour l'instant. Appuie sur + pour en ajouter une.</div>`}`;
  bindMonthNav(el); bindOps(el);
  if ($("#h-cats")) $("#h-cats").onclick = () => sheetCategories(m);
  if ($("#h-all")) $("#h-all").onclick = () => showTab("ops");
}

/* ---------- Analyse par catégorie ---------- */
function sheetCategories(m, type = "depense") {
  const list = allTx().filter(t => t.date.startsWith(m)), br = catBreakdown(list, type, 0), prevBr = catBreakdown(allTx().filter(t => t.date.startsWith(addMonths(m, -1))), type, 0);
  const prevOf = n => (prevBr.all.find(x => x[0] === n) || [0, 0])[1];
  const max = Math.max(1, ...br.parts.map(x => x.v));
  const parts5 = catBreakdown(list, type, 6).parts;
  openSheet(`<h2>${type === "depense" ? "Dépenses" : "Revenus"} · ${monthLong(m)}</h2>
    <div class="seg" style="margin-bottom:14px"><button data-ty="depense" class="${type === "depense" ? "on" : ""}">Dépenses</button><button data-ty="revenu" class="${type === "revenu" ? "on" : ""}">Revenus</button></div>
    ${!br.total ? '<div class="empty">Rien sur ce mois.</div>' : `<div class="card" style="display:flex;justify-content:center">${donut(parts5, br.total, 180, 24, `<b class="money">${eur0(br.total)}</b><small>au total</small>`)}</div>
    <div class="card" style="margin-top:12px">${br.parts.map(x => `<div class="cat-line"><div class="cl-top"><span><i style="background:${x.color}"></i>${esc(x.name)}</span><b class="money">${eur(x.v)}</b></div>
      <div class="bar"><span style="width:${(x.v / max * 100).toFixed(1)}%;background:${x.color}"></span></div>
      <div class="cl-sub"><span>${pct(x.v, br.total)} % du total</span>${chip(x.v, prevOf(x.name), type === "depense", "le mois dernier")}</div></div>`).join("")}</div>`}`);
  document.querySelectorAll("[data-ty]").forEach(b => b.onclick = () => sheetCategories(m, b.dataset.ty));
}

/* ---------- Opérations ---------- */
function renderOps() {
  const el = $("#tab-ops"), f = S.filter;
  const q = f.q.trim().toLowerCase();
  const list = allTx().filter(t => t.date.startsWith(S.month)
    && (!f.type || (f.type === "depense" ? isOut(t) : t.type === f.type))
    && (!f.acc || t.compteId === f.acc || t.compteDestId === f.acc)
    && (!q || [t.description, t.categorie, t.beneficiaire, String(t.montant).replace(".", ",")].some(x => x && String(x).toLowerCase().includes(q)))).sort(byDateDesc);
  const accs = accountsFor(["courant", "epargne", "placement"]);
  const groups = {}; for (const t of list) (groups[t.date] = groups[t.date] || []).push(t);
  const s = sums(list);
  el.innerHTML = `${monthNav()}
    <input class="search" id="o-q" type="search" placeholder="Rechercher (libellé, catégorie, montant)" value="${esc(f.q)}">
    <div class="chips-row">${[["", "Tout"], ["depense", "Dépenses"], ["revenu", "Revenus"], ["transfert", "Virements"]].map(([v, l]) => `<button class="fchip${f.type === v ? " on" : ""}" data-ft="${v}">${l}</button>`).join("")}</div>
    ${accs.length > 1 ? `<div class="chips-row">${[`<button class="fchip${!f.acc ? " on" : ""}" data-fa="">Tous les comptes</button>`].concat(accs.map(a => `<button class="fchip${f.acc === a.id ? " on" : ""}" data-fa="${esc(a.id)}">${bankBadge(a.banque, true)}${esc(a.nom)}</button>`)).join("")}</div>` : ""}
    ${list.length ? Object.keys(groups).map(d => `<div class="day-head">${dayLabel(d)}</div><div class="ops">${groups[d].map(opRow).join("")}</div>`).join("") +
      `<div class="op-sum"><span>${list.length} opération${list.length > 1 ? "s" : ""}</span><span><span class="pos money">+${eur(s.rev)}</span> · <span class="neg money">−${eur(s.dep)}</span></span></div>`
      : `<div class="card empty" style="margin-top:14px">Aucune opération ${q || f.type || f.acc ? "ne correspond à ta recherche" : "en " + monthLong(S.month).toLowerCase()}.</div>`}`;
  bindMonthNav(el); bindOps(el);
  const qi = $("#o-q");
  qi.oninput = () => { f.q = qi.value; clearTimeout(renderOps._t); renderOps._t = setTimeout(() => { const pos = qi.selectionStart; renderOps(); const n = $("#o-q"); n.focus(); n.setSelectionRange(pos, pos); }, 250); };
  el.querySelectorAll("[data-ft]").forEach(b => b.onclick = () => { f.type = b.dataset.ft; renderOps(); });
  el.querySelectorAll("[data-fa]").forEach(b => b.onclick = () => { f.acc = b.dataset.fa; renderOps(); });
}
function dayLabel(d) {
  if (d === today()) return "Aujourd'hui";
  if (d === addDays(today(), -1)) return "Hier";
  const s = new Date(d + "T12:00:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
  return s[0].toUpperCase() + s.slice(1);
}

/* ---------- Saisie / modification ---------- */
function sheetTx(tx) {
  if (!state) return;
  const editing = !!tx, usable = accountsFor(["courant", "epargne", "placement"]);
  const f = tx ? { ...tx } : { type: "depense", montant: "", categorie: "", compteId: (usable.find(a => a.type === "courant") || usable[0] || {}).id || "", compteDestId: "", date: today(), description: "", beneficiaire: "" };
  let file = null;
  const docs = tx ? state.documents.filter(d => d.transactionId === tx.id) : [];
  const accOpts = (sel, excl) => usable.filter(a => a.id !== excl).map(a => `<option value="${esc(a.id)}"${a.id === sel ? " selected" : ""}>${esc(accLabel(a))}</option>`).join("");
  const draw = () => {
    const ct = f.type === "revenu" ? "revenu" : "depense", cats = state.categories[ct];
    if (f.type === "externe" && !f.categorie) f.categorie = "Virements externes";
    openSheet(`<h2>${editing ? "Modifier l'opération" : "Nouvelle opération"}</h2>
      <div class="seg type">${[["depense", "Dépense", "dep"], ["revenu", "Revenu", "rev"], ["transfert", "Virement", "tra"], ["externe", "Externe", "ext"]].map(([v, l, c]) => `<button data-type="${v}" class="${c}${f.type === v ? " on" : ""}">${l}</button>`).join("")}</div>
      <div class="amount-field"><input id="t-amt" inputmode="decimal" placeholder="0,00" value="${esc(fmtInput(f.montant))}" aria-label="Montant"><span>€</span></div>
      ${f.type === "transfert" ? `
        <label class="field"><span>Depuis</span><select id="t-acc">${accOpts(f.compteId)}</select></label>
        <label class="field"><span>Vers</span><select id="t-dest"><option value="">Choisir…</option>${accOpts(f.compteDestId, f.compteId)}</select></label>` : `
        ${f.type === "externe" ? `<label class="field"><span>Bénéficiaire</span><input id="t-ben" value="${esc(f.beneficiaire || "")}" placeholder="Ex. mon frère"></label>` : ""}
        <div class="field"><span>Catégorie</span><div class="cat-grid">${cats.map(c => `<button data-cat="${esc(c)}" class="${f.categorie === c ? "on" : ""}">${esc(c)}</button>`).join("")}</div></div>
        <label class="field"><span>Compte</span><select id="t-acc">${usable.length ? accOpts(f.compteId) : '<option value="">Aucun compte</option>'}</select></label>`}
      <label class="field"><span>Date</span><input id="t-date" type="date" value="${esc(f.date)}"></label>
      <label class="field"><span>Libellé</span><input id="t-desc" value="${esc(f.description)}" placeholder="Facultatif"></label>
      ${docs.map(d => `<button class="attach-line" data-doc="${esc(d.id)}">${ico("file")}<span>${esc(d.nom)}</span></button>`).join("")}
      <label class="attach-line">${ico("clip")}<span id="t-file-lbl">${file ? esc(file.name) : "Joindre une photo ou un PDF"}</span><input id="t-file" type="file" accept="image/*,application/pdf" hidden></label>
      <div class="err" id="t-err" style="color:var(--out);font-weight:650;min-height:20px;margin-top:10px"></div>
      <div class="btn-row">${editing ? '<button class="btn danger" id="t-del">Supprimer</button>' : ""}<button class="btn primary" id="t-save">${editing ? "Enregistrer" : "Ajouter"}</button></div>`);
    const keep = () => {
      f.montant = $("#t-amt").value; f.date = $("#t-date").value; f.description = $("#t-desc").value;
      if ($("#t-acc")) f.compteId = $("#t-acc").value;
      if ($("#t-dest")) f.compteDestId = $("#t-dest").value;
      if ($("#t-ben")) f.beneficiaire = $("#t-ben").value;
    };
    document.querySelectorAll("[data-type]").forEach(b => b.onclick = () => { keep(); if (f.type !== b.dataset.type) { f.type = b.dataset.type; f.categorie = ""; } draw(); });
    document.querySelectorAll("[data-cat]").forEach(b => b.onclick = () => { f.categorie = b.dataset.cat; document.querySelectorAll("[data-cat]").forEach(x => x.classList.toggle("on", x === b)); });
    if ($("#t-acc") && $("#t-dest")) $("#t-acc").onchange = () => { keep(); draw(); };
    document.querySelectorAll("[data-doc]").forEach(b => b.onclick = () => viewDoc(state.documents.find(d => d.id === b.dataset.doc)));
    $("#t-file").onchange = e => { file = e.target.files[0] || null; $("#t-file-lbl").textContent = file ? file.name : "Joindre une photo ou un PDF"; };
    if (!editing) setTimeout(() => $("#t-amt") && $("#t-amt").focus(), 250);
    if ($("#t-del")) $("#t-del").onclick = async e => {
      const b = e.currentTarget;
      if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = "Confirmer la suppression"; return; }
      closeSheet(); if (await commit({ k: "del", id: tx.id })) toast("Opération supprimée");
    };
    $("#t-save").onclick = async () => {
      keep();
      const err = m => { $("#t-err").textContent = m; };
      const montant = parseAmount(f.montant);
      if (!(montant > 0)) return err("Indique un montant.");
      if (!isDate(f.date)) return err("Indique une date.");
      if (!f.compteId) return err("Choisis un compte.");
      if (f.type === "transfert" && (!f.compteDestId || f.compteDestId === f.compteId)) return err("Choisis le compte qui reçoit le virement.");
      if (f.type !== "transfert" && !f.categorie) return err("Choisis une catégorie.");
      const out = { id: tx ? tx.id : uid(), type: f.type, montant, date: f.date, description: f.description.trim(), compteId: f.compteId };
      if (f.type === "transfert") { out.compteDestId = f.compteDestId; out.categorie = ""; } else out.categorie = f.categorie;
      if (f.type === "externe") out.beneficiaire = (f.beneficiaire || "").trim();
      const btn = $("#t-save"); btn.disabled = true;
      if (file) {
        btn.textContent = "Envoi de la pièce jointe…";
        try { const doc = await uploadDoc(file, out); await commit({ k: "tx", tx: out }); await commit({ k: "doc", doc }); }
        catch (e) { btn.disabled = false; btn.textContent = editing ? "Enregistrer" : "Ajouter"; return err("Pièce jointe non envoyée : " + (e.message || "pas de connexion") + ". Réessaie ou enregistre sans pièce jointe."); }
      } else await commit({ k: "tx", tx: out });
      closeSheet(); toast(editing ? "Opération modifiée" : "Opération ajoutée");
    };
  };
  draw();
}
function sheetAuto(t) {
  const loan = accById(t.loanId);
  openSheet(`<h2>${esc(t.description)}</h2>
    <div class="kv"><span>Montant</span><b class="money ${t.type === "revenu" ? "pos" : "neg"}">${t.type === "revenu" ? "+" : "−"}${eur(t.montant)}</b></div>
    <div class="kv"><span>Date</span><b>${fmtDate(t.date)}</b></div>
    <div class="kv"><span>Compte</span><b>${esc(accLabel(accById(t.compteId)))}</b></div>
    <div class="kv"><span>Catégorie</span><b>${esc(t.categorie)}</b></div>
    <p class="muted" style="margin-top:14px;font-size:14px">Cette opération est calculée automatiquement à partir du prêt « ${esc(loan ? loan.nom : "")} ». Pour la changer, modifie le prêt sur le PC.</p>`);
}

/* ---------- Documents (chiffrés dans Dropbox, comme sur le PC) ---------- */
const DOC_MIME = { pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", heic: "image/heic", webp: "image/webp", gif: "image/gif" };
const extOf = n => (String(n).match(/\.([a-z0-9]+)$/i) || [, ""])[1].toLowerCase();
const safeName = n => String(n).normalize("NFC").replace(/[\\/:*?"<>|#%&{}$!'@+`=]/g, "_").replace(/\s+/g, " ").trim().slice(0, 80) || "document";
async function uploadDoc(file, tx) {
  if (file.size > 25 * 1048576) throw new Error("fichier trop lourd (25 Mo maximum)");
  const bytes = new Uint8Array(await file.arrayBuffer());
  let name = safeName(file.name || "photo.jpg");
  if (!extOf(name)) name += "." + (file.type === "application/pdf" ? "pdf" : (file.type.split("/")[1] || "jpg"));
  const id = Date.now().toString(36) + Array.from(crypto.getRandomValues(new Uint8Array(3)), b => b.toString(16).padStart(2, "0")).join("");
  const rel = `${tx.date.slice(0, 4)}/${id}-${name}${S.plain ? "" : ".enc"}`;
  const body = S.plain ? bytes : await Coffre.encryptDoc(S.dek, bytes);
  const r = await Dropbox.upload(`${dataDir()}/documents/${rel}`, body, null);
  if (!r.ok) throw new Error("envoi refusé");
  const cat = tx.type === "revenu" && /salaire|prime/i.test(tx.categorie) ? "Bulletins de paie" : tx.categorie === "Remboursement de prêt" ? "Crédit" : tx.type === "revenu" ? "Autres" : "Factures";
  const folder = (state.dossiers || []).find(f => f.categorie && f.categorie === cat);
  return { id, nom: name, fichier: rel, categorie: cat, date: tx.date, taille: file.size, transactionId: tx.id, compteId: tx.compteId || null, note: "", dossierId: folder ? folder.id : null };
}
async function viewDoc(doc) {
  if (!doc) return;
  openSheet(`<h2>${esc(doc.nom)}</h2><div class="empty">Ouverture…</div>`);
  try {
    const { bytes } = await Dropbox.download(`${dataDir()}/documents/${doc.fichier}`);
    const plain = Coffre.isEncryptedDoc(bytes) ? new Uint8Array(await Coffre.decryptDoc(S.dek, bytes)) : bytes;
    const ext = extOf(doc.fichier.replace(/\.enc$/, "")) || extOf(doc.nom), mime = DOC_MIME[ext] || "application/octet-stream";
    const blob = new Blob([plain], { type: mime }), url = URL.createObjectURL(blob);
    const f = new File([blob], doc.nom.includes(".") ? doc.nom : doc.nom + "." + ext, { type: mime });
    const canShare = navigator.canShare && navigator.canShare({ files: [f] });
    openSheet(`<h2>${esc(doc.nom)}</h2>
      <div class="kv"><span>Catégorie</span><b>${esc(doc.categorie)}</b></div><div class="kv"><span>Date</span><b>${fmtDate(doc.date)}</b></div>
      <div class="doc-view">${mime.startsWith("image/") ? `<img src="${url}" alt="">` : mime === "application/pdf" ? `<iframe src="${url}" title="${esc(doc.nom)}"></iframe>` : '<div class="empty">Aperçu impossible pour ce type de fichier.</div>'}</div>
      <div class="btn-row">${canShare ? `<button class="btn" id="d-share">${ico("share")}Partager / enregistrer</button>` : `<a class="btn" href="${url}" download="${esc(f.name)}">${ico("share")}Télécharger</a>`}</div>`, () => URL.revokeObjectURL(url));
    if ($("#d-share")) $("#d-share").onclick = () => navigator.share({ files: [f], title: doc.nom }).catch(() => {});
  } catch (e) {
    openSheet(`<h2>${esc(doc.nom)}</h2><div class="empty">${e.notFound ? "Ce document n'est pas (encore) dans Dropbox. Vérifie que le PC a fini de synchroniser." : "Ouverture impossible : " + esc(e.message)}</div>`);
  }
}
function sheetDocs() {
  const docs = [...state.documents].sort((a, b) => b.date.localeCompare(a.date));
  // rangés comme sur le PC : par dossier (chemin complet), sinon par catégorie
  const fb = Object.fromEntries((state.dossiers || []).map(f => [f.id, f]));
  const pathOf = id => { const out = []; for (let f = fb[id], n = 0; f && n < 30; f = fb[f.parentId], n++) out.unshift(f.nom); return out.join(" / "); };
  const useFolders = (state.dossiers || []).length > 0;
  const groups = {}; for (const d of docs) { const g = useFolders ? (d.dossierId && fb[d.dossierId] ? pathOf(d.dossierId) : "Sans dossier") : d.categorie; (groups[g] = groups[g] || []).push(d); }
  openSheet(`<h2>Documents</h2>${docs.length ? Object.keys(groups).sort((a, b) => (a === "Sans dossier") - (b === "Sans dossier") || a.localeCompare(b, "fr")).map(c => `<div class="day-head">${esc(c)}</div><div class="ops">${groups[c].map(d =>
    `<button class="op" data-doc="${esc(d.id)}"><span class="op-ico">${ico("file")}</span><span class="t"><b>${esc(d.nom)}</b><small>${fmtDate(d.date)}${d.taille ? " · " + fmtSize(d.taille) : ""}</small></span>${ico("chevron")}</button>`).join("")}</div>`).join("")
    : '<div class="empty">Aucun document. Joins une photo en ajoutant une opération, ou ajoute tes documents depuis le PC.</div>'}`);
  document.querySelectorAll("[data-doc]").forEach(b => b.onclick = () => viewDoc(state.documents.find(d => d.id === b.dataset.doc)));
}

/* ---------- Comptes ---------- */
function accSub(a) {
  if (a.type === "pret") { const li = loanInfo(a); return `${li.k}/${li.n} échéances${li.fin ? " · fin " + monthLabel(li.fin.slice(0, 7)) : ""}`; }
  if (a.type === "epargne" || a.type === "placement") { const r = accRate(a); return [a.sousType, r ? fmtRate(r) : ""].filter(Boolean).join(" · "); }
  return a.banque || "Compte courant";
}
function renderAccounts() {
  const el = $("#tab-accounts"), pat = patrimoine();
  const groups = [["courant", "Comptes courants"], ["epargne", "Épargne"], ["placement", "Placements"], ["pret", "Crédits"]];
  el.innerHTML = `<div class="card net"><small>Patrimoine net</small><div class="v money">${eur(pat.net)}</div>
      <div class="muted" style="font-size:13px;margin-top:4px">Disponible <span class="money">${eur0(pat.dispo)}</span> · Épargne <span class="money">${eur0(pat.epargne + pat.placement)}</span>${pat.dettes ? ` · Crédits <span class="money">−${eur0(pat.dettes)}</span>` : ""}</div></div>
    ${groups.map(([t, label]) => { const list = accountsFor([t]); if (!list.length) return ""; const tot = list.reduce((s, a) => s + accValue(a), 0);
      return `<div class="section-head"><h2>${label}</h2><span class="muted money">${eur(tot)}</span></div><div class="ops">${list.map(a => {
        const v = accValue(a), li = a.type === "pret" ? loanInfo(a) : null;
        return `<button class="acc" data-acc="${esc(a.id)}">${bankBadge(a.banque)}<span class="t"><b>${esc(a.nom)}</b><small>${esc(accSub(a))}</small>${li ? `<div class="progress"><span style="width:${pct(li.rembourse, li.montant)}%"></span></div>` : ""}</span>
          <span class="v money ${v < 0 ? "neg" : ""}">${eur(v)}${li ? `<small>reste dû</small>` : ""}</span></button>`; }).join("")}</div>`; }).join("")}
    ${state.comptes.length ? "" : '<div class="card empty" style="margin-top:14px">Aucun compte. Crée tes comptes depuis le logiciel PC.</div>'}`;
  el.querySelectorAll("[data-acc]").forEach(b => b.onclick = () => sheetAccount(accById(b.dataset.acc)));
}
function copyBtn(v, label) { return `<button class="link" data-copy="${esc(v)}" data-label="${esc(label)}" style="display:inline-flex;gap:4px;align-items:center">${ico("copy")}Copier</button>`; }
function bindCopy() {
  document.querySelectorAll("[data-copy]").forEach(b => b.onclick = async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); toast(b.dataset.label + " copié"); } catch { toast("Copie impossible"); }
  });
}
const fmtIban = s => s.replace(/(.{4})/g, "$1 ").trim();
function sheetAccount(a) {
  if (!a) return;
  const v = accValue(a);
  let body = `<div class="kv"><span>${a.type === "pret" ? "Reste dû" : "Solde"}</span><b class="money ${v < 0 ? "neg" : ""}">${eur(v)}</b></div>`;
  if (a.banque) body += `<div class="kv"><span>Banque</span><b>${esc(a.banque)}</b></div>`;
  if (a.type === "pret") {
    const li = loanInfo(a), deb = accById(a.pret.compteDebit);
    body += `<div class="kv"><span>Montant emprunté</span><b class="money">${eur(li.montant)}</b></div>
      <div class="kv"><span>Déjà remboursé</span><b><span class="money">${eur(li.rembourse)}</span> (${pct(li.rembourse, li.montant)} %)</b></div>
      <div class="kv"><span>Mensualité</span><b class="money">${eur(li.M)}</b></div>
      <div class="kv"><span>Prochaine échéance</span><b>${li.prochaine ? fmtDate(li.prochaine) : "Prêt terminé"}</b></div>
      <div class="kv"><span>Dernière échéance</span><b>${li.fin ? fmtDate(li.fin) : "–"}</b></div>
      <div class="kv"><span>Coût des intérêts</span><b class="money">${eur(li.totalInterets)}</b></div>
      ${deb ? `<div class="kv"><span>Prélevé sur</span><b>${esc(accLabel(deb))}</b></div>` : ""}`;
  } else if (a.type !== "courant") {
    const r = accRate(a);
    if (a.sousType) body += `<div class="kv"><span>Type</span><b>${esc(a.sousType)}</b></div>`;
    if (r) body += `<div class="kv"><span>Taux</span><b>${fmtRate(r)}</b></div>`;
    if (a.type === "placement") { const inv = accInvested(a); body += `<div class="kv"><span>Versé</span><b class="money">${eur(inv)}</b></div><div class="kv"><span>Plus-value</span><b class="money ${v - inv >= 0 ? "pos" : "neg"}">${signed(v - inv)}</b></div>`; }
  }
  if (a.iban) body += `<div class="kv"><span>IBAN</span><b class="iban money">${esc(fmtIban(a.iban))}<br>${copyBtn(a.iban, "IBAN")}</b></div>`;
  if (a.bic) body += `<div class="kv"><span>BIC</span><b class="iban">${esc(a.bic)} ${copyBtn(a.bic, "BIC")}</b></div>`;
  const ops = a.type === "pret" ? [] : allTx().filter(t => t.date <= today() && (t.compteId === a.id || t.compteDestId === a.id)).sort(byDateDesc).slice(0, 8);
  openSheet(`<div style="display:flex;align-items:center;gap:12px;margin:6px 0 10px">${bankBadge(a.banque)}<h2 style="margin:0">${esc(a.nom)}</h2></div>${body}
    ${ops.length ? `<div class="day-head" style="margin-top:20px">Dernières opérations</div><div class="ops">${ops.map(opRow).join("")}</div>` : ""}`);
  bindCopy(); bindOps($("#sheet-body"));
}
function sheetBanks() {
  const withRib = state.comptes.filter(a => a.iban);
  const banks = [...new Set(state.comptes.map(a => a.banque).filter(Boolean))].sort();
  openSheet(`<h2>Mes banques</h2>${banks.length ? banks.map(b => { const info = state.banques[b] || {}; const accs = withRib.filter(a => a.banque === b);
    return `<div class="card" style="margin-bottom:12px"><div style="display:flex;align-items:center;gap:12px">${bankBadge(b)}<b style="font-size:16px">${esc(b)}</b></div>
      ${info.conseiller ? `<div class="kv"><span>Conseiller</span><b>${esc(info.conseiller)}</b></div>` : ""}
      ${info.telephone ? `<div class="kv"><span>Téléphone</span><b><a href="tel:${esc(String(info.telephone).replace(/\s/g, ""))}" style="color:var(--accent-ui)">${esc(info.telephone)}</a></b></div>` : ""}
      ${info.agence ? `<div class="kv"><span>Agence</span><b>${esc(info.agence)}</b></div>` : ""}
      ${accs.map(a => `<div class="kv"><span>${esc(a.nom)}</span><b class="iban money">${esc(fmtIban(a.iban))}<br>${copyBtn(a.iban, "IBAN")}</b></div>`).join("")}
      ${!accs.length && !info.conseiller && !info.telephone ? '<p class="muted" style="margin-top:8px;font-size:14px">Aucun RIB enregistré.</p>' : ""}</div>`; }).join("")
    : '<div class="empty">Aucune banque. Ajoute tes comptes depuis le PC.</div>'}`);
  bindCopy();
}

/* ---------- Plus ---------- */
function renderMore() {
  const el = $("#tab-more");
  const item = (id, icon, t, sub, cls = "") => `<button class="menu-item ${cls}" id="${id}"><span class="mi-ico">${ico(icon)}</span><span class="t">${t}${sub ? `<small>${sub}</small>` : ""}</span>${cls ? "" : ico("chevron")}</button>`;
  el.innerHTML = `<div class="section-head"><h2>Ma compta</h2></div><div class="menu-list">
      ${item("m-ana", "pie", "Analyse par catégorie", monthLong(S.month))}
      ${item("m-docs", "file", "Documents", `${state.documents.length} document${state.documents.length > 1 ? "s" : ""}`)}
      ${item("m-banks", "bank", "Mes banques", "RIB à copier")}</div>
    <div class="section-head"><h2>Affichage</h2></div><div class="card">
      <div class="field" style="margin-top:0"><span>Thème</span><div class="seg" id="m-theme">${[["auto", "Auto"], ["light", "Clair"], ["dark", "Sombre"]].map(([v, l]) => `<button data-v="${v}" class="${prefs.theme === v ? "on" : ""}">${l}</button>`).join("")}</div></div>
      <div class="field"><span>Verrouillage automatique</span><div class="seg" id="m-lock">${[[1, "1 min"], [5, "5 min"], [15, "15 min"]].map(([v, l]) => `<button data-v="${v}" class="${prefs.lockMin === v ? "on" : ""}">${l}</button>`).join("")}</div></div></div>
    <div class="section-head"><h2>Synchronisation</h2></div><div class="menu-list">
      ${item("m-sync", "refresh", "Synchroniser maintenant", S.pending.length ? `${S.pending.length} modification(s) en attente` : "Fichier : " + esc(Dropbox.filePath))}
      ${item("m-file", "folder", "Changer de fichier", "")}
      ${item("m-out", "logout", "Déconnecter Dropbox", "Retire l'accès de ce téléphone", "danger")}</div>
    <div style="margin-top:16px"><button class="btn primary block" id="m-lockn">${ico("lock")}Verrouiller</button></div>
    <p class="muted" style="text-align:center;font-size:12.5px;margin-top:14px">Ma Compta · version iPhone 1.2 · données chiffrées sur ton téléphone et dans Dropbox</p>`;
  $("#m-ana").onclick = () => sheetCategories(S.month);
  $("#m-docs").onclick = sheetDocs;
  $("#m-banks").onclick = sheetBanks;
  el.querySelectorAll("#m-theme [data-v]").forEach(b => b.onclick = () => { prefs.theme = b.dataset.v; savePrefs(); applyTheme(); renderMore(); });
  el.querySelectorAll("#m-lock [data-v]").forEach(b => b.onclick = () => { prefs.lockMin = +b.dataset.v; savePrefs(); renderMore(); });
  $("#m-sync").onclick = syncNow;
  $("#m-file").onclick = () => { if (S.pending.length) return toast("Attends que les modifications en attente soient envoyées"); S.dek = null; state = null; Dropbox.setFilePath(""); gatePickFile(); };
  $("#m-out").onclick = e => {
    const b = e.currentTarget;
    if (!b.dataset.sure) { b.dataset.sure = 1; b.querySelector(".t").innerHTML = "Confirmer la déconnexion<small>La copie gardée sur ce téléphone sera effacée</small>"; return; }
    S.dek = null; state = null; S.pending = [];
    for (const k of [CACHE_KEY, PENDING_KEY]) localStorage.removeItem(k);
    Dropbox.logout(); gateConnect();
  };
  $("#m-lockn").onclick = () => lock();
}
async function syncNow() {
  if (!state) return;
  spin(true);
  try { if (S.pending.length) await flush(); await reload(); }
  catch (e) { if (e.code === "auth") return gateConnect("Connexion Dropbox expirée."); setOffline(true); toast("Pas de connexion à Dropbox"); }
  finally { spin(false); }
}

/* ---------- panneau du bas ---------- */
let onSheetClose = null;
function openSheet(html, onClose) {
  if (onSheetClose) { const f = onSheetClose; onSheetClose = null; f(); }
  $("#sheet-body").innerHTML = html; $("#sheet").hidden = false; $("#backdrop").hidden = false;
  $("#sheet-body").scrollTop = 0; onSheetClose = onClose || null;
}
function closeSheet() {
  $("#sheet").hidden = true; $("#backdrop").hidden = true; $("#sheet-body").innerHTML = "";
  if (onSheetClose) { const f = onSheetClose; onSheetClose = null; f(); }
}
// glisser le panneau vers le bas pour le fermer
(() => {
  let y0 = null;
  const grip = () => $(".sheet-grip");
  document.addEventListener("touchstart", e => { if (e.target === grip() || ($("#sheet-body").scrollTop <= 0 && $("#sheet").contains(e.target) && e.target.tagName !== "INPUT" && e.target.tagName !== "SELECT")) y0 = e.touches[0].clientY; }, { passive: true });
  document.addEventListener("touchmove", e => { if (y0 == null) return; const d = e.touches[0].clientY - y0; if (d > 0 && $("#sheet-body").scrollTop <= 0) $("#sheet").style.transform = `translateY(${d}px)`; }, { passive: true });
  document.addEventListener("touchend", e => { if (y0 == null) return; const d = e.changedTouches[0].clientY - y0; y0 = null; $("#sheet").style.transform = ""; if (d > 110 && $("#sheet-body").scrollTop <= 0) closeSheet(); });
})();

/* ================================================================ démarrage */
function wire() {
  document.querySelectorAll("[data-ico]").forEach(s => s.outerHTML = ico(s.dataset.ico));
  document.querySelectorAll(".tabbar [data-tab]").forEach(b => b.onclick = () => showTab(b.dataset.tab));
  $("#add-btn").onclick = () => sheetTx(null);
  $("#backdrop").onclick = closeSheet;
  $("#sheet-close").innerHTML = ico("x"); $("#sheet-close").onclick = closeSheet;
  $("#privacy-btn").onclick = () => { prefs.privacy = !prefs.privacy; savePrefs(); applyTheme(); render(); };
  $("#sync-btn").innerHTML = ico("refresh");
  $("#sync-btn").onclick = syncNow;
  for (const ev of ["touchstart", "keydown", "click"]) document.addEventListener(ev, () => { S.lastTouch = Date.now(); }, { passive: true });
  // verrouillage : après X minutes sans toucher l'écran, ou en revenant dans l'appli après X minutes
  setInterval(() => { if (state && !S.plain && Date.now() - S.lastTouch > prefs.lockMin * 60000) lock("Verrouillée après " + prefs.lockMin + " min sans activité"); }, 15000);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { S.hiddenAt = Date.now(); return; }
    if (state && !S.plain && S.hiddenAt && Date.now() - S.hiddenAt > prefs.lockMin * 60000) return lock();
    if (state) poll();
  });
  addEventListener("online", () => { if (state) { flush(); poll(); } });
  setInterval(() => { if (!document.hidden) poll(); }, 30000);
}
// le PC a-t-il modifié le fichier ? (petite requête, ne télécharge que si besoin)
async function poll() {
  if (!state || S.busy || !Dropbox.connected) return;
  try {
    const m = await Dropbox.metadata(Dropbox.filePath);
    if (S.offline) setOffline(false);
    if (m.rev !== S.rev && $("#sheet").hidden) await reload(true);
    else if (S.pending.length) flush();
  } catch (e) { if (e.code === "auth") return; if (!e.status) setOffline(true); }
}

async function boot() {
  applyTheme(); wire();
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
  const back = await Dropbox.finishLogin().catch(e => ({ error: e.message }));
  if (back) history.replaceState(null, "", Dropbox.redirectUri());
  if (back && back.error) return gateConnect(back.error);
  if (!Dropbox.connected) return gateConnect();
  if (!Dropbox.filePath) return gatePickFile();
  try { await openFile(); } catch (e) { gatePickFile().then(() => { $("#g-err").textContent = e.message; }); }
}
boot();
