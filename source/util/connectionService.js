// The worker validates feature names and resolves the current user's choices
// for every request, including streamed calls, retries and manual reruns.
import { getContext } from "../host/context.js";
import { checkModelReply } from "../host/reply.js";
import { gmNotify } from "../core/debug.js";

export async function generateFor(feature, messages, { stream = false, onChunk, parts } = {}) {
    const host = getContext();
    try {
        const response = await host.call("generate", {
            feature, messages, stream, parts, activeId: host.turnConnection || host.activeConnection()
        }, onChunk);
        return checkModelReply(response);
    } catch (error) {
        if (host.alive()) {
            gmNotify(error.message || "Game Manager generation failed.", "error");
            if (error instanceof Error) error.reported = true;
        }
        throw error;
    }
}
