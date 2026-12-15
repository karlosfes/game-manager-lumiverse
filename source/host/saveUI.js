import { getContext } from "./context.js";
import { encodeCampaign, decodeCampaign } from "./transfer.js";
import { confirmAction } from "../ui/confirmModal.js";
import { gmNotify } from "../core/debug.js";

export function bindSaves(host) {
    const ctx = getContext();
    $("#gm_backup").on("click", () => {
        const json = encodeCampaign(ctx.chatMetadata.game_manager);
        const a = document.createElement("a");
        a.download = "game-manager-" + host.chatId + ".json";
        a.href = URL.createObjectURL(new Blob([json], { type: "application/json" }));
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    });
    $("#gm_import_save").on("click", () => $("#gm_save_file")[0].click());
    $("#gm_save_file").on("change", async function () {
        const file = this.files?.[0];
        this.value = "";
        if (!file) return;
        try {
            const manager = decodeCampaign(await file.text());
            if (!host.alive()) return;
            const count = manager.data.characters.length;
            const ok = await confirmAction({
                title: "Replace this chat’s game?",
                message: file.name + " contains " + count + " party member" + (count === 1 ? "" : "s") +
                    ". Import replaces the campaign, its rollback history and game annotations. Your conversation stays intact. Export a backup first if needed.",
                confirmLabel: " Import game"
            });
            if (ok && host.alive()) await host.replace(manager);
        } catch (err) { gmNotify(err.message, "error"); }
    });
}
