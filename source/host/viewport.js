// Android WebViews sometimes resize only visualViewport when the keyboard
// appears. Position Game Manager within the visible part of the document.
export function bindViewport(root, notices, dialog) {
    const viewport = window.visualViewport;
    const nodes = [root, notices, dialog].filter(Boolean);
    let frame;
    function resize() {
        const height = viewport?.height || innerHeight;
        const top = viewport?.offsetTop || 0;
        for (const el of nodes) {
            el.style.setProperty("--gm-vh", Math.floor(height) + "px");
            el.style.setProperty("--gm-vtop", Math.floor(top) + "px");
            el.classList.toggle("gm_short",height < 465);
        }
        const field = document.activeElement;
        if (field && nodes.some(el => el.contains(field)) && field.matches("input,textarea,select")) {
            const rect = field.getBoundingClientRect();
            if (rect.bottom > height + top - 8 || rect.top < top) field.scrollIntoView({block:"nearest"});
        }
    }
    function queue() {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(resize);
    }
    resize();
    window.addEventListener("resize",queue);
    viewport?.addEventListener("resize",queue);
    viewport?.addEventListener("scroll",queue);
    return () => {
        cancelAnimationFrame(frame);
        window.removeEventListener("resize",queue);
        viewport?.removeEventListener("resize",queue);
        viewport?.removeEventListener("scroll",queue);
    };
}
