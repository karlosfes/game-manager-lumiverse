// Lumiverse 1.2.5 stages an assistant message before assembling a normal
// generation. A regenerate stages a blank *swipe* on the original message.
// Only the brand-new placeholder should be omitted from the game's history.
export function forTurn(messages, generationType) {
    const tail = messages.at(-1);
    if (generationType === "normal" && tail && !tail.is_user && !tail.is_system &&
        !tail.content && !tail.mes && !tail.swipe_id && messages.at(-2)?.is_user) {
        return messages.slice(0, -1);
    }
    return messages;
}
