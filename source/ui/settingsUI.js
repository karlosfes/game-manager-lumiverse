import { extension_settings } from "../host/context.js";
import { saveSettingsDebounced } from "../host/context.js";
import { extensionName } from "../core/constants.js";
import { gmNotify, logDebug } from "../core/debug.js";
import { CONTAINER_TYPES, GM_SCHEMA, defaultEntry } from "../core/schemas.js";
import { stateManager } from "../core/stateManager.js";
import { fadeOutRemove } from "../util/fx.js";
import { confirmAction } from "./confirmModal.js";

export const settingsUI = {
    init() {
        this.populatePresets();
        $("#gm_preset_select").on("change", () => {
            extension_settings[extensionName].active_preset = $("#gm_preset_select").val();
            saveSettingsDebounced();
        });
        $("#gm_preset_save").on("click", () => this.savePreset());
        $("#gm_preset_load").on("click", () => this.loadPreset());
        $("#gm_preset_delete").on("click", () => this.deletePreset());

        // Custom instructions popup (pre-pass / post-pass standing notes).
        // Category drawers (LLM, Features, ...) are plain inline-drawers,
        // toggled by the Game Manager settings shell.
        $("#gm_custom_instructions").on("click", () => this.openCustomInstructions());
    },

    // ---------- custom instructions popup ----------
    // Two standing instruction fields injected verbatim into the specialists'
    // prompt contexts: pre-pass (router) and post-pass (tracker). Use them for
    // summaries, clock times, chronograms, house rules — anything the
    // specialists should always know.
    openCustomInstructions() {
        const s = this._settings();
        s.custom_instructions = s.custom_instructions || { pre: "", post: "" };

        const overlay = $("<div>").addClass("gm_modal_overlay");
        const dialog = $("<div>").addClass("gm_modal");
        const preArea = $("<textarea>").addClass("gm_modal_textarea").val(s.custom_instructions.pre || "")
            .attr("placeholder", "Standing instructions for the PRE-PASS router (judges every action)...");
        const postArea = $("<textarea>").addClass("gm_modal_textarea").val(s.custom_instructions.post || "")
            .attr("placeholder", "Standing instructions for the POST-PASS tracker (applies state changes)...");

        // Lorebook control — book filter for the deep context injection.
        s.deep_context_outlet_mode = s.deep_context_outlet_mode || "blacklist";
        s.deep_context_outlet_list = s.deep_context_outlet_list || "";
        const filterBy = $("<select>").attr("aria-label", "Filter by").append(
            $("<option>").val("outlet").text("Named outlets"),
            $("<option>").val("book").text("World books"),
        ).val(s.deep_context_filter_by);
        const outletMode = $("<select>").append(
            $("<option>").val("blacklist").text("Blacklist (inject all except listed)"),
            $("<option>").val("whitelist").text("Whitelist (inject only listed)"),
            $("<option>").val("off").text("Off (no lorebooks / world books)"),
        ).val(s.deep_context_outlet_mode);
        const outletList = $("<input>").attr("type", "text")
            .attr("placeholder", "e.g. shops, quests, npcs — comma-separated names")
            .val(s.deep_context_outlet_list);
        // Show all to Wizard — wizard calls bypass the book filter entirely.
        s.deep_context_wizard_show_all = !!s.deep_context_wizard_show_all;
        const wizardAll = $("<label>").addClass("gm_modal_toggle").append(
            $("<input>").attr("type", "checkbox").prop("checked", !!s.deep_context_wizard_show_all),
            $("<span>").text("Show all to Wizard (scenario / character / enemy generation skips the filter)"),
        );

        const close = () => fadeOutRemove(overlay);
        const save = () => {
            s.custom_instructions.pre = String(preArea.val() || "");
            s.custom_instructions.post = String(postArea.val() || "");
            s.deep_context_filter_by = filterBy.val();
            s.deep_context_outlet_mode = String(outletMode.val() || "blacklist");
            s.deep_context_outlet_list = String(outletList.val() || "").trim();
            s.deep_context_wizard_show_all = wizardAll.find("input").prop("checked");
            saveSettingsDebounced();
            gmNotify("Custom instructions saved.", "success");
            close();
        };

        dialog.append(
            $("<b>").text("Custom instructions"),
            $("<div>").addClass("gm_modal_hint").text("Injected as a <custom> block into the respective LLM's prompt context on every call. Lumiverse macros are supported ({{char}}, {{user}}, {{time}}...)."),
            $("<label>").text("Pre-pass (router)"),
            preArea,
            $("<label>").text("Post-pass (tracker)"),
            postArea,
            $("<label>").text("Deep context world books"),
            filterBy,
            outletMode,
            outletList,
            $("<div>").addClass("gm_modal_hint").text("Filter by outlet or book name. Outlet filtering keeps ordinary lore. Off skips all lore."),
            wizardAll,
            $("<div>").addClass("gm_modal_actions").append(
                $("<div>").addClass("menu_button").text("Cancel").on("click", close),
                $("<div>").addClass("menu_button gm_modal_save").text("Save").on("click", save),
            ),
        );
        overlay.append(dialog).appendTo("#gm_host");
        overlay.on("mousedown", e => { if (e.target === overlay[0]) close(); });
    },

    _settings() {
        return extension_settings[extensionName];
    },

    getActivePreset() {
        const s = this._settings();
        return s.presets.find(p => p.name === s.active_preset) || s.presets[0] || null;
    },

    populatePresets() {
        const s = this._settings();
        const sel = $("#gm_preset_select").empty();
        for (const p of s.presets) sel.append($("<option>").val(p.name).text(p.name));
        sel.val(this.getActivePreset()?.name ?? "");
    },

    // Fresh, id-stamped entries for every character container from a preset template.
    getTemplateEntries(preset = this.getActivePreset()) {
        const out = {};
        for (const [container, type] of Object.entries(CONTAINER_TYPES)) {
            // Party-level containers (shared resources, custom) are not part of a character template.
            if (GM_SCHEMA[type].partyLevel) continue;
            out[container] = (preset?.characterTemplate?.[container] || []).map(e => defaultEntry(type, e));
        }
        return out;
    },

    savePreset() {
        this.savePresetFor(stateManager.getActiveCharacter());
    },

    // Snapshot a character's sheet + the current shared resources into a
    // preset (named via prompt). With `newName` the prompt starts empty of
    // any existing name, and reusing one asks before overwriting — so
    // "Save As..." on a sheet never silently replaces the active preset.
    async savePresetFor(char, { newName = false } = {}) {
        const s = this._settings();
        const name = window.prompt("Save preset as:", newName ? "New Preset" : (s.active_preset || "New Preset"));
        if (!name) return;
        if (newName && s.presets.some(p => p.name === name)) {
            const ok = await confirmAction({
                title: `Overwrite preset "${name}"?`,
                message: "A preset with this name already exists. Continue replaces it with this sheet.",
                confirmLabel: " Overwrite",
            });
            if (!ok) return;
        }
        const template = { resources: [], attributes: [], inventory: [], skills: [], passives: [] };
        if (char) {
            for (const container of Object.keys(template)) {
                template[container] = (char[container] || []).map(({ id, ...rest }) => structuredClone(rest));
            }
        }
        const shared = stateManager.getData().sharedResources.map(({ id, ...rest }) => structuredClone(rest));
        const preset = { name, characterTemplate: template, sharedResources: shared };
        const existing = s.presets.findIndex(p => p.name === name);
        if (existing !== -1) s.presets[existing] = preset;
        else s.presets.push(preset);
        s.active_preset = name;
        saveSettingsDebounced();
        this.populatePresets();
        gmNotify(`Preset "${name}" saved.`, "success");
        logDebug("preset saved:", preset);
    },

    async loadPreset() {
        const preset = this.getActivePreset();
        if (!preset) return;
        // Destructive: replaces every shared resource in this scenario.
        const ok = await confirmAction({
            title: `Load preset "${preset.name}"?`,
            message: "Shared resources are replaced and new characters will use this template. Existing characters keep their sheets until you load the preset onto them.",
        });
        if (!ok) return;
        const d = stateManager.getData();
        d.sharedResources = (preset.sharedResources || []).map(e => defaultEntry("shared", e));
        stateManager.emitChange("preset_loaded");
        gmNotify(
            `Preset "${preset.name}" loaded — shared resources replaced and new characters will use this template. ` +
            `Unlock edit mode and open a character to apply the template via the Preset button.`,
            "info", 8000
        );
    },

    deletePreset() {
        const s = this._settings();
        const preset = this.getActivePreset();
        if (!preset) return;
        if (preset.name === "Default Preset") {
            gmNotify("The default preset cannot be deleted.", "warning");
            return;
        }
        if (!window.confirm(`Delete preset "${preset.name}"?`)) return;
        s.presets = s.presets.filter(p => p !== preset);
        s.active_preset = s.presets[0]?.name ?? "";
        saveSettingsDebounced();
        this.populatePresets();
        gmNotify(`Preset "${preset.name}" deleted.`, "info");
    },

    async applyTemplateToCharacter(char) {
        const preset = this.getActivePreset();
        if (!preset || !char) return;
        // Destructive: overwrites every container on this sheet.
        const ok = await confirmAction({
            title: `Load "${preset.name}" onto ${char.name}?`,
            message: "Resources, attributes, inventory, skills and passives on this sheet are replaced by the preset template. This cannot be undone.",
        });
        if (!ok) return;
        const entries = this.getTemplateEntries(preset);
        for (const key of Object.keys(entries)) char[key] = entries[key];
        stateManager.emitChange("template_applied");
        gmNotify(`Applied "${preset.name}" template to ${char.name}.`, "success");
    },
};