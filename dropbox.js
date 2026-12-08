"use strict";
/* ============================================================================
   Accès à Dropbox depuis le téléphone (API HTTP officielle, sans serveur).
   Connexion OAuth 2 « PKCE » : aucun secret dans le code, l'autorisation est
   donnée par toi sur le site de Dropbox, et peut être retirée à tout moment.
   ========================================================================== */
const Dropbox = (() => {
  const LS = "ma-compta-dropbox";
  const API = "https://api.dropboxapi.com/2", CONTENT = "https://content.dropboxapi.com/2", AUTH = "https://www.dropbox.com/oauth2/authorize", TOKEN = "https://api.dropboxapi.com/oauth2/token";
  const redirectUri = () => location.origin + location.pathname.replace(/index\.html$/, "");
  let cfg = {};
  try { cfg = JSON.parse(localStorage.getItem(LS) || "{}"); } catch { cfg = {}; }
  const save = () => { try { localStorage.setItem(LS, JSON.stringify(cfg)); } catch {} };
  // les en-têtes HTTP n'acceptent que l'ASCII : les accents des chemins sont échappés
  const argHeader = o => JSON.stringify(o).replace(/[\u007f-￿]/g, c => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0"));
  const b64url = u8 => btoa(String.fromCharCode(...u8)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

  async function startLogin(appKey) {
    const verifier = b64url(crypto.getRandomValues(new Uint8Array(48)));
    const challenge = b64url(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier))));
    const st = b64url(crypto.getRandomValues(new Uint8Array(16)));
    sessionStorage.setItem("ma-compta-pkce", JSON.stringify({ verifier, st, appKey }));
    cfg.appKey = appKey; save();
    const u = new URL(AUTH);
    Object.entries({ client_id: appKey, response_type: "code", code_challenge: challenge, code_challenge_method: "S256", token_access_type: "offline", redirect_uri: redirectUri(), state: st }).forEach(([k, v]) => u.searchParams.set(k, v));
    location.assign(u.toString());
  }
  // au retour de Dropbox : échange du code contre un jeton
  async function finishLogin() {
    const q = new URLSearchParams(location.search);
    if (!q.get("code") && !q.get("error")) return null;
    history.replaceState(null, "", redirectUri());
    if (q.get("error")) return { error: q.get("error_description") || "Connexion refusée" };
    let pk; try { pk = JSON.parse(sessionStorage.getItem("ma-compta-pkce") || "null"); } catch {}
    if (!pk || pk.st !== q.get("state")) return { error: "La connexion n'a pas pu être vérifiée. Réessaie." };
    const r = await fetch(TOKEN, { method: "POST", body: new URLSearchParams({ code: q.get("code"), grant_type: "authorization_code", code_verifier: pk.verifier, client_id: pk.appKey, redirect_uri: redirectUri() }) });
    const j = await r.json();
    if (!r.ok) return { error: j.error_description || "Connexion impossible" };
    Object.assign(cfg, { appKey: pk.appKey, refresh: j.refresh_token, access: j.access_token, exp: Date.now() + (j.expires_in - 60) * 1000, account: j.account_id });
    sessionStorage.removeItem("ma-compta-pkce"); save();
    return { ok: true };
  }
  async function token() {
    if (cfg.access && cfg.exp > Date.now()) return cfg.access;
    if (!cfg.refresh) throw Object.assign(new Error("Non connecté à Dropbox"), { code: "auth" });
    const r = await fetch(TOKEN, { method: "POST", body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: cfg.refresh, client_id: cfg.appKey }) });
    const j = await r.json();
    if (!r.ok) { if (j.error === "invalid_grant") { delete cfg.refresh; save(); } throw Object.assign(new Error("Connexion Dropbox expirée"), { code: "auth" }); }
    cfg.access = j.access_token; cfg.exp = Date.now() + (j.expires_in - 60) * 1000; save();
    return cfg.access;
  }
  async function rpc(path, body) {
    const r = await fetch(API + path, { method: "POST", headers: { Authorization: "Bearer " + await token(), "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(j.error_summary || "Erreur Dropbox " + r.status), { status: r.status, body: j });
    return j;
  }
  async function download(path) {
    const r = await fetch(CONTENT + "/files/download", { method: "POST", headers: { Authorization: "Bearer " + await token(), "Dropbox-API-Arg": argHeader({ path }) } });
    if (!r.ok) { const t = await r.text(); throw Object.assign(new Error(/not_found/.test(t) ? "Fichier introuvable dans Dropbox" : "Téléchargement impossible (" + r.status + ")"), { status: r.status, notFound: /not_found/.test(t) }); }
    const meta = JSON.parse(r.headers.get("Dropbox-API-Result") || "{}");
    return { bytes: new Uint8Array(await r.arrayBuffer()), rev: meta.rev, meta };
  }
  // envoi : « update » n'écrase le fichier que s'il n'a pas changé depuis notre lecture (rev)
  async function upload(path, bytes, rev) {
    const mode = rev ? { ".tag": "update", update: rev } : { ".tag": "add" };
    const r = await fetch(CONTENT + "/files/upload", { method: "POST", headers: { Authorization: "Bearer " + await token(), "Content-Type": "application/octet-stream", "Dropbox-API-Arg": argHeader({ path, mode, autorename: false, mute: true }) }, body: bytes });
    if (r.status === 409) { const t = await r.text(); if (/conflict/.test(t)) return { conflict: true }; throw new Error("Envoi refusé par Dropbox : " + t.slice(0, 120)); }
    if (!r.ok) throw new Error("Envoi impossible (" + r.status + ")");
    return { ok: true, rev: (await r.json()).rev };
  }
  const metadata = path => rpc("/files/get_metadata", { path });
  async function findComptaFiles() {
    const j = await rpc("/files/search_v2", { query: "ma-compta", options: { filename_only: true, file_extensions: ["json"], max_results: 50 } });
    return (j.matches || []).map(m => m.metadata && m.metadata.metadata).filter(m => m && m[".tag"] === "file" && !/sauvegardes|\.ouvert\.json$|\.tmp/i.test(m.path_display))
      .map(m => ({ path: m.path_display, modified: m.server_modified, size: m.size }));
  }
  function logout() { const k = cfg.appKey; cfg = { appKey: k }; save(); }
  return {
    get connected() { return !!cfg.refresh; }, get appKey() { return cfg.appKey || ""; }, get filePath() { return cfg.path || ""; },
    setFilePath(p) { cfg.path = p; save(); }, redirectUri, startLogin, finishLogin, download, upload, metadata, findComptaFiles, logout
  };
})();
