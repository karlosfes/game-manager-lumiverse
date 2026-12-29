import { getContext } from "./context.js";
const input = () => document.querySelector('textarea[name="chat-message"]');
export const composerAnchor = () => document.querySelector('[data-spindle-mount="chat_composer_above"]')?.parentElement || input();

function currentComposer() {
    const ctx = getContext();
    if (!ctx?.alive()) return {};
    const state = ctx.composer?.getState();
    if (state?.mounted && state.chatId === ctx.chatId) return { api:ctx.composer, text:state.text };
    if (!ctx.composer && input()) return { element:input(), text:input().value };
    return {};
}

export function changeDraft(edit) {
    const {api, element, text} = currentComposer();
    if (!api && !element) return;
    const next = edit(text || "");
    if (next == null || next === text) return;
    if (api) {
        api.setText(next);
        api.focus();
        return;
    }
    // Compatibility with Lumiverse 1.2.5's React-controlled composer.
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set.call(element,next);
    element.dispatchEvent(new Event("input", {bubbles:true}));
    element.setSelectionRange(next.length,next.length);
    element.focus();
}
