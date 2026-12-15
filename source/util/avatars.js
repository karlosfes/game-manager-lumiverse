// Prefer a private uploaded portrait, then a matching character or persona.
import { getContext } from "../host/context.js";
import { stateManager } from "../core/stateManager.js";
import { logDebug } from "../core/debug.js";

const _cache = new Map(); // name (lowercase) -> { resolution, expires }
const _hooks = new Set(); // fn(name, resolution) subscribers
const _colorCache = new Map(); // url -> "rgb(r, g, b)" | null
const NULL_TTL = 30 * 1000; // misses are retried after this long

//

async function _fromUpload(key) {
    const file = stateManager.getCharacters().find(c => String(c.name).toLowerCase() === key)?.avatarFile;
    if (!/^gm-[a-f0-9-]+$/.test(file)) return null;
    const url = await getContext().call("portraitRead", { file });
    return url ? { url, fullUrl: url, source: "upload" } : null;
}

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

//

function cardImage(key, candidates, source) {
    const idx = _findNameIndex(key, candidates.map(c => String(c.name).toLowerCase()));
    const id = candidates[idx]?.image_id;
    if (!id) return null;
    const url = "/api/v1/images/" + encodeURIComponent(id);
    return { url, fullUrl: url, source };
}
function _fromCharacter(key) { return cardImage(key, getContext().portraits, "character"); }
function _fromPersona(key) { return cardImage(key, getContext().personas, "persona"); }

export async function resolveAvatar(name) {
    const key = String(name ?? "").toLowerCase();
    const cached = _cache.get(key);
    if (cached && (!cached.expires || cached.expires > Date.now())) return cached.resolution;

    let resolution = null;
    try {
        resolution = await _fromUpload(key) || await _fromCharacter(key) || await _fromPersona(key);
    } catch (e) {
        logDebug("avatar resolution failed for", name, e);
        resolution = null;
    }

    // Positives are cached until cleared; misses get a short TTL so a lookup
    // that ran before ST finished loading retries instead of sticking as the
    // placeholder forever.
    _cache.set(key, { resolution, expires: resolution ? 0 : Date.now() + NULL_TTL });

    for (const cb of _hooks) {
        try { cb(name, resolution); } catch (e) { console.error("[Game Manager] avatar hook error", e); }
    }
    return resolution;
}

// Compat wrapper: just the display URL (or null for the placeholder).
export async function getCharacterAvatar(name) {
    return (await resolveAvatar(name))?.url ?? null;
}

//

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

//

// Hook API — fired after every resolution with (name, { url, fullUrl, source }).
// Returns an unsubscribe function.
export function onAvatarResolved(cb) {
    _hooks.add(cb);
    return () => _hooks.delete(cb);
}

export function offAvatarResolved(cb) {
    _hooks.delete(cb);
}

export function clearAvatarCache() {
    _cache.clear();
}

//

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
