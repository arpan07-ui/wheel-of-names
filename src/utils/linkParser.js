/**
 * Parses a Discord message link to extract guild, channel, and message IDs.
 * @param {string} url - The Discord message URL.
 * @returns {object|null} - An object with { guildId, channelId, messageId } or null if invalid.
 */
function parseMessageLink(url) {
    const regex = /https:\/\/discord\.com\/channels\/(\d+|@me)\/(\d+)\/(\d+)/;
    const match = url.match(regex);
    
    if (!match) return null;
    
    return {
        guildId: match[1],
        channelId: match[2],
        messageId: match[3]
    };
}

module.exports = { parseMessageLink };
