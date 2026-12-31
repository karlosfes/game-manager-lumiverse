// Keep provider output inert and bounded. No chat messages or provider data
// are stored. A burst of notices shares one temporary, dismissible card.
export function summary(text) {
    const value = String(text).trim().replace(/\s+/g, " ");
    if (/\b429\b|rate limit|too many requests/i.test(value)) return "Rate limit reached. Try again later.";
    if (/\b401\b|unauthorized|invalid api key/i.test(value)) return "Check the saved connection’s credentials.";
    if (/\b403\b|forbidden|access denied/i.test(value)) return "The provider denied access.";
    if (/\brefus(ed|al)\b|content[_ ]filter|safety block/i.test(value)) return "The model declined this request.";
    if (/timeout|timed out/i.test(value)) return "The request timed out.";
    if (/\b50[0234]\b|service unavailable/i.test(value)) return "The model service is unavailable.";
    if (/ECONN|network error|failed to fetch/i.test(value)) return "Couldn’t reach the model service.";
    return value.length > 110 ? value.slice(0,107) + "…" : value;
}

export function makeToasts(root) {
    const card = document.createElement("div");
    const toggle = document.createElement("button");
    const close = document.createElement("button");
    const body = document.createElement("div");
    const count = document.createElement("span");
    const title = document.createElement("span");
    title.setAttribute("role","status");
    card.className = "gm_notice";
    toggle.type = close.type = "button";
    toggle.className = "gm_notice_toggle";
    toggle.setAttribute("aria-label","Show notification details");
    close.className = "gm_notice_close";
    close.setAttribute("aria-label","Dismiss notifications");
    close.textContent = "×";
    body.className = "gm_notice_details";
    toggle.append(title,count);
    card.append(toggle,close,body);
    let timer, entries = [], total = 0;
    const expand = open => {
        body.hidden = !open;
        toggle.setAttribute("aria-expanded",String(open));
        toggle.setAttribute("aria-label",open ? "Hide notification details" : "Show notification details");
    };
    const clear = () => {
        clearTimeout(timer);
        entries = [];
        total = 0;
        expand(false);
        card.remove();
        body.replaceChildren();
    };
    const schedule = () => {
        clearTimeout(timer);
        if (body.hidden) timer = setTimeout(clear,entries.some(e=>e.level === "error") ? 8000 : 3800);
    };
    expand(false);
    close.onclick = clear;
    toggle.onclick = () => { expand(body.hidden); schedule(); };
    return {
        clear,
        notify(message,level="info") {
            const text = String(message || "").trim().slice(0,6000)
                .replace(/(Bearer\s+|\b(?:api[_-]?key|token)=)[^\s&"]+/gi,"$1[redacted]");
            if (!text) return;
            if (level === "error" && body.hidden && !entries.some(e=>e.level === "error")) clear();
            const last = entries.find(e => e.text === text);
            if (!last) {
                entries.unshift({text,level});
                entries.length = Math.min(8,entries.length);
            } else if (level === "error") last.level = "error";
            total++;
            const primary = entries.find(e=>e.level === "error") || entries[0];
            card.className = "gm_notice gm_" + primary.level;
            title.textContent = summary(primary.text);
            count.textContent = total > 1 ? "×" + total : "";
            body.replaceChildren(...entries.map(e=>{
                const row = document.createElement("div");
                row.textContent = e.text;
                return row;
            }));
            if (!card.isConnected) root.append(card);
            schedule();
        }
    };
}
