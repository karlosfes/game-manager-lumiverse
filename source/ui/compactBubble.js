// The summary is separate from the roll animation and the combat controls.
// Expanding never triggers an action or changes a roll.
export function compactBubble(bubble) {
    const el = bubble.el;
    const toggle = $('<button type="button" class="gm_peek" aria-expanded="false"></button>');
    const text = $("<span>").addClass("gm_peek_text");
    const icon = $("<i>").addClass("fa-solid fa-dice-d20");
    const more = $("<i>").addClass("fa-solid fa-chevron-up");
    const dismiss = $('<button type="button" class="gm_peek_close" aria-label="Dismiss result">×</button>');
    const row = $("<div>").addClass("gm_peek_row").append(toggle.append(icon,text,more),dismiss);
    const update = () => {
        const lines = el.find(".gm_status_line");
        const latest = lines.last().text();
        const heading = el.find(".gm_dice_status,.gm_status_text").first().text();
        const title = latest || heading || "Game Manager";
        text.text((lines.length > 1 ? lines.length + " updates · " : "") + title);
        icon.toggleClass("fa-dice-d20", !lines.length).toggleClass("fa-bell", !!lines.length);
    };
    toggle.on("click", () => {
        const open = !el.hasClass("gm_peek_open");
        el.toggleClass("gm_peek_open",open);
        toggle.attr("aria-expanded",String(open));
        more.toggleClass("fa-chevron-down",open).toggleClass("fa-chevron-up",!open);
        if (open) clearTimeout(bubble._closeTimer);
        else if (el.is(".gm_status_done,.gm_note_only,.gm_dice_resolved")) {
            clearTimeout(bubble._closeTimer);
            bubble._closeTimer = setTimeout(()=>bubble.close(),3000);
        }
    });
    // Hiding the visual never cancels a pending choice or pipeline.
    dismiss.on("click", () => {
        el.addClass("gm_peek_dismissed").removeClass("gm_peek_open");
        if (el.is(".gm_status_done,.gm_note_only,.gm_dice_resolved")) bubble.close(true);
    });
    el.prepend(row);
    update();
    return update;
}

export function scheduleBubble(bubble, delay) {
    clearTimeout(bubble._closeTimer);
    if (!bubble.el?.hasClass("gm_peek_open")) bubble._closeTimer = setTimeout(()=>bubble.close(),delay);
}

// Only the phone layout folds these summaries. Keep the original result
// nodes and handlers in place when the device rotates or a chat remounts.
export function resultGroup(contents, label) {
    const group = $("<div>").addClass("gm_result_group");
    const button = $('<button type="button" aria-expanded="false"></button>').addClass("gm_result_label");
    button.append($("<i>").addClass("fa-solid fa-dice-d20"), $("<span>").text(label));
    button.on("click", e => {
        e.stopPropagation();
        button.attr("aria-expanded", String(button.attr("aria-expanded") !== "true"));
    });
    return group.append(button, $("<div>").addClass("gm_result_rows").append(contents));
}

export function roundSummary(cards) {
    const groups = cards?.groups || [];
    const first = groups[0];
    const label = [first?.who,first?.result].filter(Boolean).join(" · ") || "Round results";
    return groups.length > 1 ? label + " · +" + (groups.length - 1) + " more" : label;
}
