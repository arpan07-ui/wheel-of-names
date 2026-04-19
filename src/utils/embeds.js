const { EmbedBuilder } = require('discord.js');

/**
 * Creates the "Giveaway Ended" embed based on the screenshot.
 * @param {string} reward 
 * @param {number} participantCount 
 * @param {Date} endTime 
 * @returns {EmbedBuilder}
 */
function createResultEmbed(reward, participantCount, endTime) {
    return new EmbedBuilder()
        .setTitle('🎉 New giveaway 🎉 [RESULTS]')
        .setDescription('The winners of this giveaway are tagged above! Congratulations 🎉')
        .addFields({ name: 'Prize', value: reward, inline: false })
        .setFooter({ 
            text: `Giveaway Ended • Total Participants: ${participantCount}`,
        })
        .setTimestamp(endTime)
        .setColor('#00bfff'); // Light blue color
}

module.exports = { createResultEmbed };
