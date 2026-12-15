export const composerInput = () => document.querySelector('textarea[name="chat-message"]');
export const composerAnchor = () => document.querySelector('[data-spindle-mount="chat_composer_above"]')?.parentElement || composerInput();

// React tracks assignments made through the element setter. Dispatch the
// actual input event after writing through the native prototype instead.
export function commitDraft(ta) {
    const value = ta.value;
    ta.value = "";
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set.call(ta, value);
    ta.dispatchEvent(new Event("input", { bubbles: true }));
    ta.setSelectionRange(value.length, value.length);
}
