// Spindle reattaches injected wrappers when virtualized bubbles remount.
import { getContext } from "../host/context.js";
const restorers = new Set();
const mounts = new Map();
let observer, timer;
export function registerAttachmentRestorer(fn) { restorers.add(fn); }

function wrapper(index) {
    const { chat, dom } = getContext();
    const msg = chat[index];
    if (!msg) return;
    const current = mounts.get(msg.id);
    if (current?.isConnected) {
        current.setAttribute("mesid", index);
        return current;
    }
    const target = dom.findMessageElement(msg.id);
    if (!target) return;
    if (current) dom.uninject(current);
    const root = dom.inject(target, '<div class="gm_anchor"></div><div class="gm_cards"></div>', 'beforeend');
    root.classList.add("gm_message");
    root.setAttribute("mesid", index);
    mounts.set(msg.id, root);
    return root;
}
export function onMessageRendered(index, callback) {
    const parent = wrapper(index);
    if (parent) callback(parent);
}
export function restore() {
    const { chat, dom } = getContext();
    const indices = new Map(chat.map((m, i) => [m.id, i]));
    for (const [id, root] of mounts) {
        if (!indices.has(id)) {
            dom.uninject(root);
            mounts.delete(id);
        }
    }
    for (const { messageId } of dom.listMessageElements()) {
        const i = indices.get(messageId);
        const msg = chat[i];
        if (!msg || (!mounts.has(messageId) && !Object.keys(msg).some(k => k.startsWith("gm_")))) continue;
        const root = wrapper(i);
        if (root) {
            root.classList.toggle("gm_latest",i === chat.length-1);
            for (const fn of restorers) fn(root, msg);
        }
    }
}
export function initAttachmentRestore() {
    observer = new MutationObserver(() => {
        if (!timer) timer = setTimeout(() => { timer = null; restore(); }, 180);
    });
    observer.observe(document.body, { subtree: true, childList: true });
    restore();
}
export function cleanupAttachments() {
    observer?.disconnect();
    clearTimeout(timer);
    for (const el of mounts.values()) getContext().dom.uninject(el);
    mounts.clear();
}
