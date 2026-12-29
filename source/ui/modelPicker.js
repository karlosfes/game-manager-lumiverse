import { ACTIVE, GROUPS, MODELS, resolveModel } from "../host/models.js";

// Available from Spindle settings with or without an open chat. Only the
// worker persists IDs. Loading or saving this form never invokes a model.
export function modelPicker($, rpc, active, notify) {
    const dialog = $(`<dialog id="gm_models" aria-labelledby="gm_models_title">
        <header><div><small>GAME MANAGER</small><h2 id="gm_models_title">Models by feature</h2></div>
          <button type="button" class="gm_models_close" aria-label="Close">×</button></header>
        <p>Choose saved Lumiverse connections for all your games. Your story connection stays unchanged.</p>
        <div class="gm_model_search"><input type="search" placeholder="Find a feature…" aria-label="Find a feature">
          <button type="button" class="gm_refresh_models">Refresh connections</button></div>
        <nav aria-label="Model categories"></nav>
        <div class="gm_models_info" role="status"></div>
        <div class="gm_models_list"></div>
        <footer><span role="status"></span><button type="button" class="gm_models_cancel">Cancel</button>
        <button type="button" class="gm_save_models">Save choices</button></footer>
    </dialog>`).appendTo(document.body);
    const el = dialog[0], list = dialog.find(".gm_models_list"), info = dialog.find(".gm_models_info");
    const input = dialog.find("input"), status = dialog.find("footer span"), save = dialog.find(".gm_save_models");
    let loaded, draft = {}, tab = "turn", revision = 0, pending = false;
    const describe = p => p ? [p.name, p.model, p.provider].filter(Boolean).join(" · ") : "Unavailable";
    const button = (id, label) => $("<button type='button'>").text(label).attr("data-group",id).on("click",() => {
        tab = id;
        input.val("");
        render();
    });
    for (const [key,label] of GROUPS) dialog.find("nav").append(button(key,label));
    function dirty() {
        return loaded && [...MODELS.keys()].some(key => (loaded.data[key] || "") !== (draft[key] || ""));
    }
    function render(keepScroll = false) {
        const scroll = keepScroll ? list[0].scrollTop : 0;
        const q = input.val().trim().toLowerCase();
        const profiles = loaded?.profiles || [];
        list.empty();
        for (const b of dialog.find("nav button")) b.setAttribute("aria-pressed", String(!q && b.dataset.group === tab));
        let count = 0;
        for (const [id, group, rows] of GROUPS) {
            if (!q && id !== tab) continue;
            for (const [key, label, parent, hint] of rows) {
                if (q && !(group + " " + label + " " + hint).toLowerCase().includes(q)) continue;
                const field = "gm_model_" + key;
                const row = $("<div>").addClass("gm_model_row");
                const caption = $("<label>").attr("for",field).append($("<b>").text(label), $("<span>").text(hint));
                const select = $("<select>").attr({id:field, "data-feature":key, "aria-label":label});
                const option = (id, text) => select.append($("<option>").val(id).text(text));
                const value = draft[key] || "";
                const current = resolveModel("default", {}, profiles, active());
                const resolved = resolveModel(key, draft, profiles, active());
                if (parent) {
                    const inherited = resolveModel(parent, draft, profiles, active());
                    option("", "Use " + MODELS.get(parent).label + " · " + (inherited?.name || "Unavailable"));
                    option(ACTIVE, "Active connection · " + (current?.name || "None"));
                } else option("", "Active connection · " + (current?.name || "None"));
                for (const p of profiles) option(p.id, describe(p));
                if (value && value !== ACTIVE && !resolved) option(value, "Missing connection — choose another");
                select.val(value);
                const detail = $("<small>").text(!resolved ? "No model available for this feature"
                    : value && value !== ACTIVE ? "Saved connection · " + resolved.name
                    : [resolved.model || resolved.name, resolved.provider].filter(Boolean).join(" · "));
                const control = $("<div>").append(select, detail);
                row.toggleClass("gm_model_missing", !resolved).append(caption, control);
                list.append(row);
                count++;
            }
        }
        if (!count) list.append($("<p>").text("No matching features."));
        list[0].scrollTop = scroll;
        let missing = 0;
        for (const [key,v] of Object.entries(draft)) if (v && v !== ACTIVE && !profiles.some(p => p.id === v)) missing++;
        info.text(!profiles.length ? "Save an LLM connection in Lumiverse, then refresh here."
            : missing ? "A saved connection was removed. Affected requests stop until you choose another model."
            : "Router and tracker details share their parent call by default. Each different connection you assign within a pass can add one billed request and receives that pass’s context.");
        info.toggleClass("gm_model_alert",!profiles.length || !!missing);
        status.text(dirty() ? "Unsaved changes" : profiles.length + " saved " + (profiles.length === 1 ? "connection" : "connections"));
        save.prop("disabled", !dirty() || pending);
    }
    async function refresh(reset) {
        if (!el.open || pending) return;
        const n = ++revision;
        if (reset) {
            loaded = null;
            draft = {};
            list.empty();
            status.text("");
            info.text("Loading saved connections…");
            save.prop("disabled",true);
        }
        try {
            const next = await rpc(null, "models");
            if (!el.open || revision !== n || pending) return;
            if (!dirty() || reset) {
                loaded = next;
                draft = { ...next.data };
            } else loaded.profiles = next.profiles;
            render(!reset);
        } catch (error) { info.text(error.message).addClass("gm_model_alert"); }
    }
    function open() {
        if (el.open) return;
        tab = "turn";
        input.val("");
        el.showModal();
        refresh(true);
    }
    dialog.on("change","select", function () {
        if (!loaded) return;
        if (this.value) draft[this.dataset.feature] = this.value;
        else delete draft[this.dataset.feature];
        const focus = this.id;
        render(true);
        document.getElementById(focus)?.focus({preventScroll:true});
    });
    input.on("input", () => render());
    dialog.find(".gm_refresh_models").on("click", () => refresh(false));
    dialog.find(".gm_models_cancel, .gm_models_close").on("click", () => { if (!pending) el.close(); });
    dialog.on("cancel", e => { if (pending) e.preventDefault(); });
    save.on("click",async () => {
        if (!dirty() || pending) return;
        pending = true;
        revision++;
        dialog.find("button, input, select").prop("disabled",true);
        status.text("Saving…");
        try {
            loaded = await rpc(null,"saveModels",{ version:loaded.version, values:draft });
            el.close();
            notify("Model choices saved.", "success");
        } catch (error) {
            info.text(error.message + " Close and reopen Models to reload saved choices.").addClass("gm_model_alert");
            status.text("Unsaved changes");
        } finally {
            pending = false;
            dialog.find("button, input, select").prop("disabled",false);
        }
    });
    return { open, refresh: () => refresh(false), destroy() { revision++; el.close(); dialog.remove(); } };
}
