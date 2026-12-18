// The helper is synchronous. Older Spindle hosts only need an opaque ID
// to match a reply to a request in this tab's pending request map.
export function requestId(ctx) {
    if ((ctx.host?.capabilities?.["frontend-uuid-v1"] ?? 0) >= 1 && typeof ctx.uuid?.v4 === "function") {
        return ctx.uuid.v4();
    }
    // getRandomValues is also available on a LAN served over plain HTTP.
    const words = globalThis.crypto.getRandomValues(new Uint32Array(4));
    return Array.from(words, word => word.toString(16).padStart(8, "0")).join("");
}
