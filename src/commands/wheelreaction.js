const { SlashCommandBuilder } = require('discord.js');
const { parseMessageLink } = require('../utils/linkParser');
const { startSpin } = require('../utils/spin');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('wheelreaction')
        .setDescription('Spin a wheel based on users who reacted to a specific message.')
        .addStringOption(option => 
            option.setName('link')
                .setDescription('The link to the Discord message.')
                .setRequired(true))
        .addUserOption(option => 
            option.setName('winner')
                .setDescription('Secretly select a specific winner.')
                .setRequired(false)),
    async execute(interaction) {
        await interaction.deferReply();

        const link = interaction.options.getString('link');
        const forcedWinner = interaction.options.getUser('winner');

        const parsed = parseMessageLink(link);
        if (!parsed) {
            return interaction.editReply({ content: '❌ Invalid Discord message link. Format: `https://discord.com/channels/guildId/channelId/messageId`' });
        }

        const { channelId, messageId } = parsed;

        try {
            const channel = await interaction.client.channels.fetch(channelId);
            if (!channel || !channel.isTextBased()) {
                return interaction.editReply({ content: '❌ Could not find the specified channel or it is not a text channel.' });
            }

            const message = await channel.messages.fetch(messageId);
            if (!message) {
                return interaction.editReply({ content: '❌ Could not find the specified message.' });
            }

            // Fetch all reactors
            const reactions = message.reactions.cache;
            if (reactions.size === 0) {
                return interaction.editReply({ content: '❌ This message has no reactions.' });
            }

            const reactorUsers = new Map();

            for (const [_, reaction] of reactions) {
                let lastId;
                while (true) {
                    const fetchedUsers = await reaction.users.fetch({ limit: 100, after: lastId });
                    if (fetchedUsers.size === 0) break;
                    
                    fetchedUsers.forEach(user => {
                        if (!user.bot) {
                            reactorUsers.set(user.id, user);
                        }
                    });
                    
                    lastId = fetchedUsers.lastKey();
                    if (fetchedUsers.size < 100) break;
                }
            }

            const usersArray = Array.from(reactorUsers.values()).map(user => ({
                id: user.id,
                user: user,
                displayName: user.username // Fallback to username for non-guild context if needed
            }));

            // Convert users to member-like objects for the generator
            const participants = [];
            for (const user of usersArray) {
                const member = interaction.guild.members.cache.get(user.id) || await interaction.guild.members.fetch(user.id).catch(() => null);
                participants.push(member || { user: user.user, id: user.id });
            }

            if (participants.length === 0) {
                return interaction.editReply({ content: '❌ No human users found in message reactions.' });
            }

            let selectedMember;
            if (forcedWinner) {
                selectedMember = participants.find(p => p.id === forcedWinner.id);
                if (!selectedMember) {
                    return interaction.editReply({ content: '❌ The secretly selected winner did not react to that message.' });
                }
            } else {
                const randomIndex = Math.floor(Math.random() * participants.length);
                selectedMember = participants[randomIndex];
            }

            await startSpin(interaction, participants, selectedMember);
        } catch (error) {
            console.error('Error in wheelreaction:', error);
            await interaction.editReply({ content: '❌ Failed to fetch reactions. Ensure I have "Read Message History" permission in that channel.' });
        }
    },
};
