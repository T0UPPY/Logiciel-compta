"use strict";
/* ============================================================================
   Coffre-fort de Ma Compta — version navigateur (iPhone).
   Strictement compatible avec coffre.js (version PC) :
   - clé de données 256 bits, AES-256-GCM (WebCrypto) ;
   - clé enveloppée par le mot de passe et par la clé de secours, via scrypt (hash-wasm) ;
   - le mot de passe n'est jamais enregistré.
   ========================================================================== */
(function (root) {
  const FORMAT = "ma-compta-chiffre";
  const KDF = { name: "scrypt", N: 1 << 17, r: 8, p: 1 };
  const enc = new TextEncoder(), dec = new TextDecoder();
  const AAD_DATA = enc.encode("ma-compta/donnees/v1");
  const AAD_KEY = enc.encode("ma-compta/cle/v1");
  const DOC_MAGIC = enc.encode("MCDOC1");
  const RECOVERY_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const subtle = (root.crypto || globalThis.crypto).subtle;
  const rnd = n => (root.crypto || globalThis.crypto).getRandomValues(new Uint8Array(n));

  const b64 = u8 => { let s = ""; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
  const unb64 = s => { const bin = atob(String(s || "")); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; };
  const concat = (...arrs) => { const out = new Uint8Array(arrs.reduce((a, x) => a + x.length, 0)); let o = 0; for (const a of arrs) { out.set(a, o); o += a.length; } return out; };

  async function deriveKey(secret, salt, kdf = KDF) {
    const hw = root.hashwasm || (typeof require === "function" ? require("hash-wasm") : null);
    return hw.scrypt({ password: enc.encode(String(secret).normalize("NFC")), salt, costFactor: kdf.N, blockSize: kdf.r, parallelism: kdf.p, hashLength: 32, outputType: "binary" });
  }
  const importKey = raw => subtle.importKey("raw", raw, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
  async function seal(keyRaw, plain, aad) {
    const iv = rnd(12);
    const out = new Uint8Array(await subtle.encrypt({ name: "AES-GCM", iv, additionalData: aad, tagLength: 128 }, await importKey(keyRaw), plain));
    return { iv, ct: out.subarray(0, out.length - 16), tag: out.subarray(out.length - 16) };
  }
  async function open(keyRaw, iv, tag, ct, aad) {
    const out = await subtle.decrypt({ name: "AES-GCM", iv, additionalData: aad, tagLength: 128 }, await importKey(keyRaw), concat(ct, tag));
    return new Uint8Array(out);   // lève une erreur si la clé est fausse ou les données modifiées
  }

  function newRecoveryKey() { const b = rnd(30); let s = ""; for (const x of b) s += RECOVERY_ALPHABET[x & 31]; return s.match(/.{5}/g).join("-"); }
  const normRecovery = k => String(k || "").toUpperCase().replace(/[^A-Z0-9]/g, "");

  async function wrap(dek, secret) {
    const salt = rnd(16), kek = await deriveKey(secret, salt);
    const { iv, tag, ct } = await seal(kek, dek, AAD_KEY);
    return { salt: b64(salt), iv: b64(iv), tag: b64(tag), cle: b64(ct) };
  }
  async function unwrap(env, secret, kdf) {
    const kek = await deriveKey(secret, unb64(env.salt), kdf);
    return open(kek, unb64(env.iv), unb64(env.tag), unb64(env.cle), AAD_KEY);
  }
  const isEncrypted = obj => !!obj && obj.format === FORMAT;
  const headerOf = o => ({ format: o.format, v: o.v, chiffrement: o.chiffrement, kdf: o.kdf, motDePasse: o.motDePasse, secours: o.secours });
  async function unlockWithPassword(obj, password) { try { return await unwrap(obj.motDePasse, password, obj.kdf || KDF); } catch { return null; } }
  async function unlockWithRecovery(obj, recovery) { if (!obj.secours) return null; try { return await unwrap(obj.secours, normRecovery(recovery), obj.kdf || KDF); } catch { return null; } }
  async function setPassword(obj, dek, password) { return { ...headerOf(obj), motDePasse: await wrap(dek, password) }; }

  async function encryptData(header, dek, data) {
    const { iv, tag, ct } = await seal(dek, enc.encode(JSON.stringify(data)), AAD_DATA);
    return { ...headerOf(header), iv: b64(iv), tag: b64(tag), donnees: b64(ct) };
  }
  async function decryptData(obj, dek) {
    return JSON.parse(dec.decode(await open(dek, unb64(obj.iv), unb64(obj.tag), unb64(obj.donnees), AAD_DATA)));
  }
  async function encryptDoc(dek, bytes) { const { iv, tag, ct } = await seal(dek, bytes, DOC_MAGIC); return concat(DOC_MAGIC, iv, tag, ct); }
  const isEncryptedDoc = u8 => u8.length >= 34 && DOC_MAGIC.every((b, i) => u8[i] === b);
  async function decryptDoc(dek, u8) {
    if (!isEncryptedDoc(u8)) throw new Error("Document non chiffré");
    return open(dek, u8.subarray(6, 18), u8.subarray(18, 34), u8.subarray(34), DOC_MAGIC);
  }

  const api = { FORMAT, isEncrypted, unlockWithPassword, unlockWithRecovery, setPassword, encryptData, decryptData, encryptDoc, decryptDoc, isEncryptedDoc, newRecoveryKey, normRecovery };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.Coffre = api;
})(typeof window !== "undefined" ? window : globalThis);
