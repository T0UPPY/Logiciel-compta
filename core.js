"use strict";
/* Calculs partagés avec la version PC — fichier généré par build-core.js à partir de app.js.
   Ne pas modifier à la main : modifier app.js puis relancer « node build-core.js ». */
let state;
const accById = id => state.comptes.find(c => c.id === id);
const money = v => `<span class="money">${eur(v)}</span>`;
const signed = v => (v > 0 ? "+" : "") + eur(v);

const DATA_VERSION = 3;

const DEFAULT_CATS = {
  depense: ["Logement", "Alimentation", "Transport", "Factures & abonnements", "Remboursement de prêt", "Virements externes", "Santé", "Restaurants & sorties", "Loisirs", "Shopping", "Cadeaux", "Impôts & taxes", "Divers"],
  revenu: ["Salaire", "Primes", "Remboursements", "Ventes", "Aides & allocations", "Intérêts & dividendes", "Autres revenus"]
};

const DOC_CATS = ["Bulletins de paie", "Impôts", "Relevés bancaires", "Factures", "Contrats", "Crédit", "Épargne & placements", "Santé", "Logement", "Véhicule", "Autres"];

const ACC_TYPES = { courant: "Compte courant", epargne: "Épargne", placement: "Placement", pret: "Crédit / prêt" };

const SUBTYPES = {
  epargne: ["Livret A", "LDDS", "LEP", "Livret Jeune", "CEL", "Livret bancaire (super livret)", "Compte à terme", "Autre livret"],
  placement: ["Assurance-vie", "PEA", "PEA-PME", "Compte-titres", "PEL", "PER (épargne retraite)", "Épargne salariale (PEE, PERCO)", "SCPI", "Crypto-actifs", "Autre placement"]
};

const subGroup = sub => SUBTYPES.placement.includes(sub) ? "placement" : "epargne";

const RATES_HISTORY = {
  livretA: [["2023-02-01", 3], ["2025-02-01", 2.4], ["2025-08-01", 1.7], ["2026-02-01", 1.5], ["2026-08-01", 1.7]],
  lep: [["2023-08-01", 6], ["2024-02-01", 5], ["2024-08-01", 4], ["2025-02-01", 3.5], ["2025-08-01", 2.7], ["2026-02-01", 2.5]],
  cel: [["2023-02-01", 2], ["2025-02-01", 1.5], ["2025-08-01", 1.25], ["2026-02-01", 1], ["2026-08-01", 1.25]]
};

const REGULATED = { "Livret A": "livretA", "LDDS": "livretA", "LEP": "lep", "CEL": "cel", "Livret Jeune": "livretA" };

let onlineRates = null;

function officialRate(sub) {
  const key = REGULATED[sub]; if (!key) return null;
  const hist = RATES_HISTORY[key], t = today();
  let r = null; for (const [d, v] of hist) if (d <= t) r = v;
  if (onlineRates) {
    if (key === "livretA" && onlineRates.livretA) r = onlineRates.livretA;
    if (key === "lep" && onlineRates.lep) r = onlineRates.lep;
    if (key === "cel" && onlineRates.livretA) r = Math.round(onlineRates.livretA * 2 / 3 * 4) / 4;   // CEL = 2/3 du Livret A, arrondi au quart de point
  }
  return r;
}

const rateSourceText = () => onlineRates && onlineRates.fetchedAt ? `Taux officiel vérifié sur service-public.gouv.fr le ${new Date(onlineRates.fetchedAt).toLocaleDateString("fr-FR")}` : "Taux officiel (table intégrée au logiciel ; vérification en ligne impossible pour le moment)";

const accRate = acc => (acc.tauxAuto && REGULATED[acc.sousType] ? officialRate(acc.sousType) : acc.taux) || 0;

const fmtRate = v => String(Math.round(v * 100) / 100).replace(".", ",") + " %";

const BANKS = {
  "crédit agricole": "#00785f", "credit agricole": "#00785f", "crédit mutuel": "#0a4a9c", "credit mutuel": "#0a4a9c",
  "boursobank": "#d1127a", "boursorama": "#d1127a", "revolut": "#2b3bd6", "bnp paribas": "#00915a", "société générale": "#e4002b",
  "societe generale": "#e4002b", "lcl": "#14267a", "la banque postale": "#e8a400", "caisse d'épargne": "#d6262f", "caisse d'epargne": "#d6262f",
  "cic": "#0f5aa7", "banque populaire": "#05327a", "fortuneo": "#7ab51d", "hello bank": "#00a3e0", "n26": "#2f9e8f", "ing": "#ff6200",
  "lydia": "#0b6cf5", "shine": "#1fa37a", "qonto": "#6b4ff6", "trade republic": "#222222", "linxea": "#1b6e8f", "yomoni": "#e85c41"
};

const BANK_NAMES = ["Crédit Agricole", "Crédit Mutuel", "BoursoBank", "Revolut", "BNP Paribas", "Société Générale", "LCL", "La Banque Postale", "Caisse d'Épargne", "CIC", "Banque Populaire", "Fortuneo", "Hello bank!", "N26", "ING", "Trade Republic", "Lydia", "Qonto"];

const blank = () => ({ version: DATA_VERSION, transactions: [], categories: JSON.parse(JSON.stringify(DEFAULT_CATS)), budgets: {}, comptes: [], documents: [], dossiers: [], banques: {} });

const isDate = d => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d);

const num = v => { const n = +v; return isFinite(n) ? n : 0; };

function normalize(s) {
  const d = blank();
  if (!s || typeof s !== "object") return d;
  const cats = (arr, def) => Array.isArray(arr) && arr.length ? [...new Set(arr.map(String).filter(Boolean))] : def;
  const out = { ...s, version: Math.max(DATA_VERSION, num(s.version)) };
  out.categories = { ...(s.categories || {}), depense: cats(s.categories && s.categories.depense, d.categories.depense), revenu: cats(s.categories && s.categories.revenu, d.categories.revenu) };
  out.budgets = {};
  if (s.budgets && typeof s.budgets === "object") for (const [k, v] of Object.entries(s.budgets)) if (num(v) > 0) out.budgets[k] = num(v);

  out.comptes = [];
  for (const c of Array.isArray(s.comptes) ? s.comptes : []) {
    if (!c || !c.id || !c.nom) continue;
    const type = ACC_TYPES[c.type] ? c.type : "courant";
    const acc = { ...c, id: String(c.id), nom: String(c.nom), banque: String(c.banque || ""), type, sousType: String(c.sousType || ""),
      soldeInitial: num(c.soldeInitial), dateInitiale: isDate(c.dateInitiale) ? c.dateInitiale : "", taux: num(c.taux), tauxAuto: !!c.tauxAuto,
      titulaire: String(c.titulaire || ""), iban: String(c.iban || "").replace(/\s+/g, "").toUpperCase(), bic: String(c.bic || "").replace(/\s+/g, "").toUpperCase() };
    acc.valorisations = Array.isArray(c.valorisations) ? c.valorisations.filter(v => v && isDate(v.date) && isFinite(+v.valeur)).map(v => ({ ...v, valeur: num(v.valeur) })).sort((a, b) => a.date.localeCompare(b.date)) : [];
    if (type === "pret") {
      const p = c.pret || {};
      acc.pret = { ...p, montant: Math.abs(num(p.montant)), taux: num(p.taux), dureeMois: Math.max(1, Math.round(num(p.dureeMois)) || 1),
        datePremiere: isDate(p.datePremiere) ? p.datePremiere : today(), assurance: Math.abs(num(p.assurance)), mensualite: Math.abs(num(p.mensualite)),
        compteDebit: p.compteDebit ? String(p.compteDebit) : "",
        compteCredit: p.compteCredit ? String(p.compteCredit) : "", dateDeblocage: isDate(p.dateDeblocage) ? p.dateDeblocage : "",
        echeancier: Array.isArray(p.echeancier) ? p.echeancier.filter(r => r && isDate(r.date)).map(r => ({ date: r.date, capital: num(r.capital), interets: num(r.interets), assurance: num(r.assurance), total: num(r.total), crd: num(r.crd) })).sort((a, b) => a.date.localeCompare(b.date)) : [] };
    }
    out.comptes.push(acc);
  }
  const ids = new Set(out.comptes.map(c => c.id));
  for (const c of out.comptes) if (c.pret) for (const k of ["compteDebit", "compteCredit"]) if (c.pret[k] && (!ids.has(c.pret[k]) || c.pret[k] === c.id)) c.pret[k] = "";
  out.banques = s.banques && typeof s.banques === "object" && !Array.isArray(s.banques) ? s.banques : {};

  out.transactions = [];
  for (const t of Array.isArray(s.transactions) ? s.transactions : []) {
    if (!t || !isDate(t.date)) continue;
    const montant = Math.round(Math.abs(num(t.montant)) * 100) / 100;
    if (!(montant > 0)) continue;
    const type = ["revenu", "depense", "transfert", "externe"].includes(t.type) ? t.type : "depense";
    const o = { ...t, id: String(t.id || uid()), date: t.date, type, montant, description: String(t.description || ""),
      compteId: ids.has(t.compteId) ? t.compteId : null };
    if (type === "transfert") { o.compteDestId = ids.has(t.compteDestId) ? t.compteDestId : null; o.categorie = ""; }
    else {
      delete o.compteDestId;
      const ct = type === "revenu" ? "revenu" : "depense";
      o.categorie = String(t.categorie || (type === "revenu" ? "Autres revenus" : type === "externe" ? "Virements externes" : "Divers"));
      if (type === "externe") o.beneficiaire = String(t.beneficiaire || ""); else delete o.beneficiaire;
      if (!out.categories[ct].includes(o.categorie)) out.categories[ct].push(o.categorie);
    }
    out.transactions.push(o);
  }

  out.dossiers = [];
  for (const f of Array.isArray(s.dossiers) ? s.dossiers : []) if (f && f.id && f.nom) out.dossiers.push({ ...f, id: String(f.id), nom: String(f.nom).slice(0, 80), parentId: f.parentId ? String(f.parentId) : null, categorie: String(f.categorie || "") });
  const fids = new Set(out.dossiers.map(f => f.id)), fby = Object.fromEntries(out.dossiers.map(f => [f.id, f]));
  for (const f of out.dossiers) {          // parent inconnu ou boucle → dossier remis à la racine
    if (f.parentId && !fids.has(f.parentId)) f.parentId = null;
    for (let p = f.parentId, n = 0; p; p = fby[p] && fby[p].parentId, n++) if (p === f.id || n > 30) { f.parentId = null; break; }
  }
  out.documents = [];
  for (const doc of Array.isArray(s.documents) ? s.documents : []) {
    if (!doc || !doc.id || !doc.fichier) continue;
    out.documents.push({ ...doc, id: String(doc.id), nom: String(doc.nom || doc.fichier), fichier: String(doc.fichier), categorie: String(doc.categorie || "Autres"),
      date: isDate(doc.date) ? doc.date : today(), taille: num(doc.taille), transactionId: doc.transactionId ? String(doc.transactionId) : null, note: String(doc.note || ""), dossierId: doc.dossierId && fids.has(String(doc.dossierId)) ? String(doc.dossierId) : null });
  }
  return out;
}

function migrate(raw) {
  const v = num(raw && raw.version) || 1;
  const s = normalize(raw);
  if (v < 2) {
    for (const [type, c] of [["depense", "Remboursement de prêt"], ["depense", "Impôts & taxes"], ["revenu", "Intérêts & dividendes"]])
      if (!s.categories[type].includes(c)) s.categories[type].push(c);
  }
  if (v < 3 && !s.categories.depense.includes("Virements externes")) s.categories.depense.push("Virements externes");
  return s;
}

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const eurF = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });

const eur0F = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });

const eur = v => eurF.format(v), eur0 = v => eur0F.format(v);

const pad = n => String(n).padStart(2, "0");

const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };

const thisMonth = () => today().slice(0, 7);

const fmtDate = d => d ? d.split("-").reverse().join("/") : "";

const MOIS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];

const MOIS_LONG = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

const monthLabel = ym => { const [y, m] = ym.split("-"); return `${MOIS[+m - 1]} ${y}`; };

const monthLong = ym => { const [y, m] = ym.split("-"); const s = MOIS_LONG[+m - 1]; return s[0].toUpperCase() + s.slice(1) + " " + y; };

const addMonths = (ym, n) => { let [y, m] = ym.split("-").map(Number); m += n; while (m < 1) { m += 12; y--; } while (m > 12) { m -= 12; y++; } return `${y}-${pad(m)}`; };

function addMonthsDate(d, n) {
  const [y, m, day] = d.split("-").map(Number);
  const ym = addMonths(`${y}-${pad(m)}`, n), [yy, mm] = ym.split("-").map(Number);
  const last = new Date(yy, mm, 0).getDate();
  return `${ym}-${pad(Math.min(day, last))}`;
}

const parseAmount = v => { const n = parseFloat(String(v).replace(/[\s  €]/g, "").replace(",", ".")); return isFinite(n) ? Math.round(n * 100) / 100 : NaN; };

const fmtInput = v => v ? String(v).replace(".", ",") : "";

const fmtSize = b => b < 1024 ? b + " o" : b < 1048576 ? (b / 1024).toFixed(0) + " Ko" : (b / 1048576).toFixed(1).replace(".", ",") + " Mo";

function sums(list) { let rev = 0, dep = 0; for (const t of list) { if (t.type === "revenu") rev += t.montant; else if (t.type === "depense" || t.type === "externe") dep += t.montant; } return { rev, dep, solde: rev - dep }; }

const isOut = t => t.type === "depense" || t.type === "externe";

function bankColor(name) {
  const k = String(name || "").trim().toLowerCase();
  if (BANKS[k]) return BANKS[k];
  let h = 0; for (const ch of k) h = (h * 31 + ch.charCodeAt(0)) % 360;
  return `hsl(${h} 45% 42%)`;
}

function bankInitials(name) {
  const w = String(name || "?").replace(/[^\p{L}\p{N} ']/gu, " ").split(/[\s']+/).filter(x => x && !/^(de|du|la|le|d|l|des)$/i.test(x));
  if (!w.length) return "?";
  return (w.length === 1 ? w[0].slice(0, 2) : w[0][0] + w[1][0]).toUpperCase();
}

const accLabel = c => c ? (c.banque ? `${c.banque} · ${c.nom}` : c.nom) : "";

const LOAN_CAT = "Emprunt (prêt versé)";

function autoTx() {
  const out = [], t = today();
  for (const c of state.comptes) {
    if (c.type !== "pret") continue;
    // l'argent emprunté arrive sur le compte choisi à la date du déblocage : c'est une entrée d'argent, rangée dans la catégorie « Emprunt »
    if (c.pret.compteCredit && accById(c.pret.compteCredit) && c.pret.dateDeblocage && c.pret.dateDeblocage <= t)
      out.push({ id: `auto:${c.id}:deblocage`, auto: true, loanId: c.id, date: c.pret.dateDeblocage, type: "revenu", montant: Math.round(loanInfo(c).montant * 100) / 100,
        categorie: LOAN_CAT, description: `Déblocage du prêt · ${c.nom}`, compteId: c.pret.compteCredit });
    if (!c.pret.compteDebit || !accById(c.pret.compteDebit)) continue;
    const rows = schedule(c), N = rows.length;
    for (const r of rows) {
      if (r.date > t) break;
      out.push({ id: `auto:${c.id}:${r.n}`, auto: true, loanId: c.id, date: r.date, type: "depense", montant: Math.round(r.total * 100) / 100,
        categorie: "Remboursement de prêt", description: `Échéance ${r.n}/${N} · ${c.nom}`, compteId: c.pret.compteDebit });
    }
  }
  return out;
}

let _txCache = { key: null, list: null };

function allTx() {
  const key = today();
  if (_txCache.key !== key || _txCache.state !== state || _txCache.arr !== state.transactions || _txCache.len !== state.transactions.length || _txCache.ver !== txVersion)
    _txCache = { key, state, arr: state.transactions, len: state.transactions.length, ver: txVersion, list: state.transactions.concat(autoTx()) };
  return _txCache.list;
}

let txVersion = 0;

function flows(acc, after, inclusive = true, until = null) {
  let v = 0;
  for (const t of allTx()) {
    if (after && (inclusive ? t.date < after : t.date <= after)) continue;
    if (until && t.date > until) continue;
    if (t.compteId === acc.id) v += t.type === "revenu" ? t.montant : -t.montant;
    if (t.type === "transfert" && t.compteDestId === acc.id) v += t.montant;
  }
  return v;
}

function schedule(acc) {
  const p = acc.pret;
  if (p.echeancier && p.echeancier.length)
    return p.echeancier.map((r, i) => ({ n: i + 1, date: r.date, capital: r.capital, interets: r.interets, assurance: r.assurance, total: r.total || (r.capital + r.interets + r.assurance), crd: r.crd }));
  const P = p.montant, n = p.dureeMois, r = p.taux / 1200;
  const calc = r ? P * r / (1 - Math.pow(1 + r, -n)) : P / n;
  const M = p.mensualite > 0 ? p.mensualite : calc;
  const rows = []; let crd = P;
  for (let i = 0; i < n; i++) {
    const interets = crd * r; let capital = Math.min(crd, M - interets);
    if (i === n - 1) capital = crd;
    crd = Math.max(0, crd - capital);
    rows.push({ n: i + 1, date: addMonthsDate(p.datePremiere, i), capital, interets, assurance: p.assurance, total: capital + interets + p.assurance, crd });
  }
  return rows;
}

function loanInfo(acc, at = today()) {
  const rows = schedule(acc), n = rows.length, imported = !!(acc.pret.echeancier && acc.pret.echeancier.length);
  let k = 0; while (k < n && rows[k].date <= at) k++;
  const montant = imported ? Math.round((rows[0].crd + rows[0].capital) * 100) / 100 : acc.pret.montant;
  const crd = k ? rows[k - 1].crd : montant, next = rows[k] || null;
  return { M: next ? next.total : (n ? rows[n - 1].total : 0), assurance: next ? next.assurance : (n ? rows[n - 1].assurance : 0), k, n, crd, montant, rembourse: montant - crd,
    fin: n ? rows[n - 1].date : null, prochaine: next ? next.date : null, imported,
    totalInterets: rows.reduce((a, x) => a + x.interets, 0), totalAssurance: rows.reduce((a, x) => a + x.assurance, 0), differe: rows.filter(x => x.capital === 0).length };
}

function accValue(acc) {
  if (acc.type === "pret") return -loanInfo(acc).crd;
  if (acc.type === "placement" && acc.valorisations.length) {
    const last = acc.valorisations[acc.valorisations.length - 1];
    return last.valeur + flows(acc, last.date, false);
  }
  return acc.soldeInitial + flows(acc, acc.dateInitiale);
}

const accInvested = acc => acc.soldeInitial + flows(acc, acc.dateInitiale);

function patrimoine(ids) {
  const r = { dispo: 0, epargne: 0, placement: 0, dettes: 0 };
  for (const c of state.comptes) {
    if (ids && !ids.has(c.id)) continue;
    const v = accValue(c);
    if (c.type === "courant") r.dispo += v; else if (c.type === "epargne") r.epargne += v; else if (c.type === "placement") r.placement += v; else r.dettes += -v;
  }
  r.net = r.dispo + r.epargne + r.placement - r.dettes;
  return r;
}

function accValueAt(acc, date) {
  if (acc.type === "pret") return -loanInfo(acc, date).crd;
  if (acc.dateInitiale && date < acc.dateInitiale) return null;
  if (acc.type === "placement" && acc.valorisations.length) {
    const vs = acc.valorisations.filter(v => v.date <= date);
    if (vs.length) { const last = vs[vs.length - 1]; return last.valeur + flows(acc, last.date, false, date); }
  }
  return acc.soldeInitial + flows(acc, acc.dateInitiale, true, date);
}

function balanceAt(date, ids) {
  let v = 0, any = false;
  for (const c of state.comptes) {
    if (c.type === "pret" || (ids && !ids.has(c.id))) continue;
    const x = accValueAt(c, date); if (x != null) { v += x; any = true; }
  }
  return any ? v : null;
}

const addDays = (d, n) => { const x = new Date(d + "T12:00:00"); x.setDate(x.getDate() + n); return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`; };

const CAT_COLORS = ["#0b7a5e", "#5cc7a0", "#f0a04b", "#4b8fe2", "#d0566b", "#8c6bd1", "#c9a227", "#3aa0b5"];

const OTHER_COLOR = "#9aa4b1";

function catBreakdown(list, type = "depense", top = 5) {
  const totals = {};
  for (const t of list) if (type === "depense" ? isOut(t) : t.type === "revenu") totals[t.categorie || "Sans catégorie"] = (totals[t.categorie || "Sans catégorie"] || 0) + t.montant;
  const rows = Object.entries(totals).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]);
  const total = rows.reduce((a, x) => a + x[1], 0);
  let parts = rows.map(([name, v], i) => ({ name, v, color: CAT_COLORS[i % CAT_COLORS.length] }));
  if (top && parts.length > top) { const rest = parts.slice(top - 1); parts = parts.slice(0, top - 1).concat({ name: "Autres", v: rest.reduce((a, x) => a + x.v, 0), color: OTHER_COLOR, rest: rest.map(x => x.name) }); }
  return { parts, total, all: rows };
}

const pct = (v, t) => t ? Math.round(v / t * 100) : 0;

let _gid = 0;

function sparkLine(vals, color = "var(--accent-ui)", w = 132, h = 46) {
  vals = vals.filter(v => v != null);
  if (vals.length < 2) return "";
  const min = Math.min(...vals), max = Math.max(...vals), span = max - min || 1;
  const pts = vals.map((v, i) => [2 + i / (vals.length - 1) * (w - 6), h - 4 - (v - min) / span * (h - 10)]);
  const d = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
  const id = "sg" + (++_gid), last = pts[pts.length - 1];
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".32"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>
    <path d="${d} L${last[0].toFixed(1)} ${h} L${pts[0][0].toFixed(1)} ${h}Z" fill="url(#${id})"/><path d="${d}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
    <circle cx="${last[0].toFixed(1)}" cy="${last[1].toFixed(1)}" r="3" fill="${color}"/></svg>`;
}

function sparkBars(vals, color, w = 132, h = 46) {
  const max = Math.max(1, ...vals), n = vals.length, gap = 4, bw = (w - gap * (n - 1)) / n;
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true">${vals.map((v, i) => {
    const bh = Math.max(2, v / max * (h - 4));
    return `<rect x="${(i * (bw + gap)).toFixed(1)}" y="${(h - bh).toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="2.5" fill="${color}" opacity="${i === n - 1 ? 1 : .38}"/>`;
  }).join("")}</svg>`;
}

function donut(parts, total, size, th, centerHtml) {
  const r = (size - th) / 2, C = 2 * Math.PI * r, gap = parts.length > 1 ? 2 : 0;
  let off = 0, segs = "";
  for (const p of parts) {
    const len = Math.max(0, p.v / total * C - gap);
    segs += `<circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${p.color}" stroke-width="${th}" stroke-dasharray="${len.toFixed(2)} ${(C - len).toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}"><title>${esc(p.name)} : ${eur(p.v)} (${Math.round(p.v / total * 100)} %)</title></circle>`;
    off += p.v / total * C;
  }
  return `<div class="donut" style="width:${size}px;height:${size}px"><svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="Répartition par catégorie">
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--sunken)" stroke-width="${th}"/>
    <g transform="rotate(-90 ${size / 2} ${size / 2})">${segs}</g></svg><div class="donut-center">${centerHtml}</div></div>`;
}

function chip(cur, prev, invert, refName) {
  if (prev == null || !prev) return "";
  const d = (cur - prev) / Math.abs(prev) * 100, ref = refName ? `<span class="chip-ref">vs ${refName}</span>` : "";
  if (Math.abs(d) < 0.5) return `<span class="chip">= stable</span>${ref}`;
  const good = invert ? d < 0 : d > 0;
  return `<span class="chip ${good ? "good" : "bad"}">${d > 0 ? "↗" : "↘"} ${d > 0 ? "+" : "−"}${Math.abs(d) >= 1000 ? "999+" : Math.abs(d).toFixed(0)} %</span>${ref}`;
}
