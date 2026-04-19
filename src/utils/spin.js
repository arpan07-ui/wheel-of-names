const { AttachmentBuilder } = require('discord.js');
const { generateWheelGif } = require('./wheelGenerator');

/**
 * Orchestrates the wheel spin animation.
 * @param {object} interaction - The Discord interaction.
 * @param {Array} allMembers - Everyone participating.
 * @param {object} finalWinner - The determined winner.
 * @param {boolean} silent - If true, returns the attachment instead of replying.
 */
async function startSpin(interaction, allMembers, finalWinner, silent = false) {
    try {
        const gifBuffer = await generateWheelGif(allMembers, finalWinner);
        const attachment = new AttachmentBuilder(gifBuffer, { name: 'wheel.gif' });

        if (silent) {
            return attachment;
        }

        // Final edit with the actual result
        await interaction.editReply({ 
            content: `### We have a winner!\n# ${finalWinner.user.toString()}`, 
            files: [attachment],
            embeds: [] 
        });
    } catch (error) {
        console.error('Error during spin animation:', error);
        if (interaction.deferred && !silent) {
            await interaction.editReply({ content: '❌ There was an error generating the wheel animation.' });
        }
        throw error;
    }
}

module.exports = { startSpin };
