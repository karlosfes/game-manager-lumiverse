// The host's preparation deadline keeps running while a mobile browser
// throttles timers. A hidden animation should never hold up narration.
export function visualDelay(ms, page = globalThis.document) {
    if (!page?.addEventListener || page.hidden) return Promise.resolve();
    return new Promise(resolve => {
        const finish = () => {
            clearTimeout(timer);
            page.removeEventListener("visibilitychange",finish);
            page.removeEventListener("freeze",finish);
            resolve();
        };
        const timer = setTimeout(finish,ms);
        page.addEventListener("visibilitychange",finish);
        page.addEventListener("freeze",finish);
    });
}
