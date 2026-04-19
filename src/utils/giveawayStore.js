const activeGiveaways = new Map();

/**
 * Stores a giveaway.
 * @param {string} messageId 
 * @param {object} data - { roleId, winnerId, reward, participants: Set, endTime, guildId }
 */
function saveGiveaway(messageId, data) {
    activeGiveaways.set(messageId, data);
}

function getGiveaway(messageId) {
    return activeGiveaways.get(messageId);
}

function deleteGiveaway(messageId) {
    activeGiveaways.delete(messageId);
}

module.exports = { saveGiveaway, getGiveaway, deleteGiveaway };
