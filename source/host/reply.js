// Detect explicit refusals before parsing or merging tool blocks. An XML
// repair call must never retry a provider's decision to decline a request.
export function checkModelReply(response) {
    const text = typeof response === "string" ? response : response?.content;
    const declined = response?.refusal || /^(content_filter|safety|refusal)$/i.test(response?.finish_reason);
    const prefix = /^\s*(?:(?:I[’']m sorry|I apologize|Sorry)[,.! ]+(?:but )?)?I (?:can(?:not|[’']t)|won[’']t|am unable to) (?:assist|help|comply|fulfi[l]+|provide|generate|respond|continue|process|write|complete|create)\b/i;
    if (declined || prefix.test(text)) {
        const detail = String(response?.refusal || text || "").trim().slice(0,1200);
        throw new Error("Model refused the request." + (detail ? " " + detail : ""));
    }
    return text;
}
