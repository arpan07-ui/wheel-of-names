const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const ms = require('ms');
const { saveGiveaway } = require('../utils/giveawayStore');
const { startSpin } = require('../utils/spin');
const { createResultEmbed } = require('../utils/embeds');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('wheelschedule')
        .setDescription('Schedule a wheel spin giveaway.')
        .addStringOption(option => 
            option.setName('time')
                .setDescription('Duration (e.g., 10s, 5m, 1h)')
                .setRequired(true))
        .addRoleOption(option => 
            option.setName('role')
                .setDescription('Role required to participate.')
                .setRequired(true))
        .addStringOption(option => 
            option.setName('reward')
                .setDescription('The prize for the winner.')
                .setRequired(true))
        .addUserOption(option => 
            option.setName('winner')
                .setDescription('Secretly select a specific winner.')
                .setRequired(false)),
    async execute(interaction) {
        const timeInput = interaction.options.getString('time');
        const role = interaction.options.getRole('role');
        const reward = interaction.options.getString('reward');
        const forcedWinner = interaction.options.getUser('winner');

        const duration = ms(timeInput);
        if (!duration || duration < 5000) {
            return interaction.reply({ content: '❌ Invalid time format. Please use something like `10s`, `5m`, or `1h`. Minimum 5 seconds.', ephemeral: true });
        }

        const endTime = new Date(Date.now() + duration);
        const unixEnd = Math.floor(endTime.getTime() / 1000);

        const embed = new EmbedBuilder()
            .setTitle('🎡 Spin Wheel Giveaway 🎡')
            .setDescription(`Click the button below to enter the Giveaway!\n\n**Ends:** <t:${unixEnd}:R>\n**Required Role:** ${role}\n**Prize:** ${reward}`)
            .setColor('#ffd700');

        const enterButton = new ButtonBuilder()
            .setCustomId('enter_giveaway')
            .setLabel('ENTER')
            .setStyle(ButtonStyle.Danger) // Red color as requested
            .setEmoji('🎟️');

        const viewButton = new ButtonBuilder()
            .setCustomId('view_participants')
            .setLabel('Participants')
            .setStyle(ButtonStyle.Secondary)
            .setEmoji('👥');

        const row = new ActionRowBuilder().addComponents(enterButton, viewButton);

        const message = await interaction.reply({ embeds: [embed], components: [row], fetchReply: true });

        // Save giveaway state
        saveGiveaway(message.id, {
            roleId: role.id,
            winnerId: forcedWinner ? forcedWinner.id : null,
            reward: reward,
            participants: new Set(),
            endTime: endTime,
            guildId: interaction.guild.id,
            channelId: interaction.channelId
        });

        // Set timer to end giveaway
        setTimeout(async () => {
            const { getGiveaway, deleteGiveaway } = require('../utils/giveawayStore');
            const data = getGiveaway(message.id);
            if (!data) return;

            const participantsArray = Array.from(data.participants);
            
            // 1. Update the ORIGINAL message to say it ended
            const endedEmbed = new EmbedBuilder()
                .setTitle('🎡 Giveaway Ended 🎡')
                .setDescription(`This giveaway for **${reward}** has ended.\n\n**Total Participants:** ${participantsArray.length}`)
                .setColor('#666666')
                .setTimestamp();
            
            await interaction.editReply({ 
                embeds: [endedEmbed], 
                components: [] 
            }).catch(() => {});

            if (participantsArray.length === 0) {
                await interaction.channel.send({ content: `❌ The giveaway for **${reward}** ended with no participants.` });
                deleteGiveaway(message.id);
                return;
            }

            // 2. Resolve participants to member-like objects
            const guild = interaction.guild;
            const fullParticipants = [];
            for (const id of participantsArray) {
                const member = guild.members.cache.get(id) || await guild.members.fetch(id).catch(() => null);
                if (member) {
                    fullParticipants.push(member);
                } else {
                    const user = await interaction.client.users.fetch(id).catch(() => null);
                    if (user) fullParticipants.push({ user, id });
                }
            }

            // Determine winner
            let selectedWinner;
            if (data.winnerId && participantsArray.includes(data.winnerId)) {
                selectedWinner = fullParticipants.find(p => p.id === data.winnerId);
            } else {
                selectedWinner = fullParticipants[Math.floor(Math.random() * fullParticipants.length)];
            }

            // 3. Post the spin results in a NEW message
            try {
                const attachment = await startSpin(interaction, fullParticipants, selectedWinner, true);
                const resultEmbed = createResultEmbed(data.reward, fullParticipants.length, data.endTime);
                
                await interaction.channel.send({
                    content: `${selectedWinner.user.toString()}`,
                    embeds: [resultEmbed],
                    files: [attachment]
                });
            } catch (error) {
                console.error('Error ending scheduled giveaway:', error);
            }

            deleteGiveaway(message.id);
        }, duration);
    },
};
