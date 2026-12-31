// Prefer a private uploaded portrait, then a matching character or persona.
import { getContext } from "../host/context.js";
import { playerNames } from "../core/stateManager.js";
import { logDebug } from "../core/debug.js";

const _cache = new Map();
const _colorCache = new Map();
const norm = v => String(v ?? "").normalize("NFKC").toLowerCase().trim().replace(/\s+/g, " ");
let library;
// ---------- name matching ----------
// Index of the first name that equals the key, else the first whose WORD
// sequence contains the other's words contiguously and in the same order,
// in EITHER direction — "Brann" finds "Brann Holt" and vice versa,
// but "Dain" and "Nida" are different names (no whole word in common).
// -1 = none.
function _findNameIndex(key, names) {
    const exact = names.findIndex(n => n === key);
    if (exact !== -1) return exact;
    const kw = key.split(/\s+/).filter(Boolean);
    if (!kw.length) return -1;
    return names.findIndex(n => {
        const nw = String(n || "").split(/\s+/).filter(Boolean);
        if (!nw.length) return false;
        const [short, long] = kw.length <= nw.length ? [kw, nw] : [nw, kw];
        for (let i = 0; i <= long.length - short.length; i++) {
            let ok = true;
            for (let j = 0; j < short.length; j++) {
                if (long[i + j] !== short[j]) { ok = false; break; }
            }
            if (ok) return true;
        }
        return false;
    });
}

// Host avatar routes account for legacy files, crops and chat-specific add-ons.
export function portraitCandidates(sheet, ctx, index, player) {
    const keys = [sheet.name, ...(Array.isArray(sheet.aliases) ? sheet.aliases : [])].map(norm).filter(Boolean);
    const candidates = new Map();
    const add = (record, source) => {
        if (!record) return;
        const {id, image_id, updated_at} = record;
        if (id) {
            const path = "/api/v1/" + (source === "persona" ? "personas/" : "characters/") + encodeURIComponent(id) + "/avatar";
            const chat = source === "persona" ? "&chat_id=" + encodeURIComponent(ctx.chatId) : "";
            const suffix = chat + "&v=" + encodeURIComponent(updated_at || image_id || "");
            const url = path + "?size=sm" + suffix;
            candidates.set(url,{url,fullUrl:path+"?size=lg"+suffix,source});
        }
        if (image_id) {
            const url = "/api/v1/images/" + encodeURIComponent(image_id);
            candidates.set(url,{url,fullUrl:url,source});
        }
    };
    const card = ctx.characters?.[0];
    if (keys.some(k => k === "{{user}}" || player.map(norm).includes(k))) add(ctx.persona,"persona");
    if (keys.some(k => k === "{{char}}" || k === norm(card?.name))) add(card,"character");
    const groups = [[index.portraits || [],"character"],[index.personas || [],"persona"]];
    for (const key of keys) {
        for (const [rows,source] of groups) {
            for (const row of rows) if (norm(row.name) === key) add(row,source);
        }
    }
    for (const [rows,source] of groups) {
        const names = rows.map(c=>norm(c.name));
        for (const key of keys) add(rows[_findNameIndex(key,names)],source);
    }
    return [...candidates.values()];
}

function loads(url) {
    return new Promise(resolve => {
        const image = new Image();
        image.onload = () => resolve(image.naturalWidth > 0);
        image.onerror = () => resolve(false);
        image.src = url;
    });
}

async function lookup(sheet, ctx, players) {
    if (/^gm-[a-f0-9-]{36}$/.test(sheet.avatarFile)) {
        try {
            const url = await ctx.call("portraitRead", {file:sheet.avatarFile});
            if (url && await loads(url)) return {url,fullUrl:url,source:"upload"};
        } catch (e) { logDebug("Custom portrait unavailable", e.message); }
    }
    // The active chat's portraits work immediately, even while a large
    // library is loading. Only request that library for unmatched actors.
    const tried = new Set();
    for (const pass of [0,1]) {
        if (!ctx.alive()) return null;
        if (pass && !library) library = ctx.call("portraits").catch(e => {
            logDebug("Portrait library unavailable",e.message);
            library = null;
            return {};
        });
        const index = pass ? await library : {};
        for (const candidate of portraitCandidates(sheet,ctx,index,players)) {
            if (tried.has(candidate.url)) continue;
            tried.add(candidate.url);
            if (await loads(candidate.url)) return candidate;
        }
    }
    return null;
}

export function resolveAvatar(sheet) {
    const ctx = getContext(), players = playerNames();
    const id = JSON.stringify([sheet.id,sheet.name,sheet.aliases,sheet.avatarFile,players,ctx.persona?.id,ctx.persona?.image_id,ctx.characters[0]?.image_id]);
    if (!_cache.has(id)) _cache.set(id,lookup(sheet,ctx,players).catch(e=>{
        logDebug("Portrait lookup failed", e.message);
        _cache.delete(id);
        return null;
    }));
    return _cache.get(id);
}

export function clearAvatarCache() {
    library = null;
    _cache.clear();
    _colorCache.clear();
}

// Average color of a picture ("almost just the color of the image"): drawn
// to a tiny canvas and averaged. Same-origin pictures only — a tainted canvas
// makes getImageData throw, which is caught and returns null. Cached per URL.
export async function extractDominantColor(url) {
    if (!url) return null;
    if (_colorCache.has(url)) return _colorCache.get(url);
    let color = null;
    try {
        const img = await new Promise((resolve, reject) => {
            const el = new Image();
            el.onload = () => resolve(el);
            el.onerror = reject;
            el.src = url;
        });
        const size = 16;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, size, size);
        const { data } = ctx.getImageData(0, 0, size, size);
        let r = 0, g = 0, b = 0, n = 0;
        for (let i = 0; i < data.length; i += 4) {
            if (data[i + 3] < 128) continue; // skip transparent pixels
            r += data[i]; g += data[i + 1]; b += data[i + 2]; n++;
        }
        if (n) color = _readableColor(r / n, g / n, b / n);
    } catch (e) {
        logDebug("dominant color extraction failed for", url, e);
    }
    _colorCache.set(url, color);
    return color;
}

// Normalizes an average color into a readable TEXT color: keeps the hue but
// clamps lightness and saturation, so dark images can't produce dark-on-dark
// names (a dark red portrait) and blinding ones don't vibrate.
function _readableColor(r, g, b) {
    const [h, s, l] = _rgbToHsl(r, g, b);
    const L = Math.min(0.78, Math.max(0.6, l));
    const S = Math.min(0.85, Math.max(0.35, s));
    return `hsl(${Math.round(h)}, ${Math.round(S * 100)}%, ${Math.round(L * 100)}%)`;
}

function _rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    const l = (max + min) / 2;
    let h = 0, s = 0;
    if (max !== min) {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
        else if (max === g) h = (b - r) / d + 2;
        else h = (r - g) / d + 4;
        h *= 60;
    }
    return [h, s, l];
}

// Keep image bytes out of the per-turn snapshots. Rasterize to bound
// storage and WebSocket traffic and to drop embedded file metadata.
export async function uploadCharacterAvatar(file) {
    const image = await createImageBitmap(file);
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 800 / Math.max(image.width, image.height));
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
    image.close();
    return getContext().call("portraitSave", { data: canvas.toDataURL("image/jpeg", .86) });
}
export async function deleteCharacterAvatar(file) {
    if (/^gm-[a-f0-9-]+$/.test(file)) await getContext().call("portraitDelete", { file });
}
