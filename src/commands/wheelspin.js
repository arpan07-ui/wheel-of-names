const { SlashCommandBuilder } = require('discord.js');
const { startSpin } = require('../utils/spin');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('wheelspin')
        .setDescription('Spin a wheel to select a random winner from a role.')
        .addRoleOption(option => 
            option.setName('role')
                .setDescription('The role participating in the spin.')
                .setRequired(true))
        .addUserOption(option => 
            option.setName('winner')
                .setDescription('Secretly select a specific winner.')
                .setRequired(false)),
    async execute(interaction) {
        await interaction.deferReply();

        const role = interaction.options.getRole('role');
        const forcedWinner = interaction.options.getUser('winner');

        const guild = interaction.guild;
        console.log(`[wheelspin] Starting fetch for guild ${guild.id}`);
        try {
            await guild.members.fetch();
            console.log(`[wheelspin] Fetch complete.`);
        } catch (error) {
            console.error("Failed to fetch members:", error);
            return interaction.editReply({ content: 'Failed to fetch members. Please check my permissions. I need the Server Members Intent enabled.' });
        }

        const membersWithRole = role.members.filter(m => !m.user.bot);
        const membersArray = Array.from(membersWithRole.values());

        if (membersArray.length === 0) {
            return interaction.editReply({ content: `There are no humans with the role ${role}.` });
        }

        let selectedMember;
        if (forcedWinner) {
            const member = guild.members.cache.get(forcedWinner.id);
            if (member) {
                selectedMember = member;
            } else {
                return interaction.editReply({ content: 'The secretly selected winner is not in the server.' });
            }
        } else {
            const randomIndex = Math.floor(Math.random() * membersArray.length);
            selectedMember = membersArray[randomIndex];
        }

        console.log(`[wheelspin] Starting generation with ${membersArray.length} members. Winner: ${selectedMember.user.tag}`);
        await startSpin(interaction, membersArray, selectedMember);
        console.log(`[wheelspin] Spin completed successfully.`);
    },
};
