require('dotenv').config();
const { Client, GatewayIntentBits, Collection, MessageFlags } = require('discord.js');
const fs = require('fs');
const path = require('path');
const { getGiveaway } = require('./utils/giveawayStore');

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildMessageReactions
    ]
});

client.commands = new Collection();
const commandsPath = path.join(__dirname, 'commands');
const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));

for (const file of commandFiles) {
    const filePath = path.join(commandsPath, file);
    const command = require(filePath);
    if ('data' in command && 'execute' in command) {
        client.commands.set(command.data.name, command);
    } else {
        console.log(`[WARNING] The command at ${filePath} is missing a required "data" or "execute" property.`);
    }
}

client.once('ready', (c) => {
    console.log(`Ready! Logged in as ${c.user.tag}`);
});

client.on('interactionCreate', async interaction => {
    try {
        // 1. Handle Slash Commands
        if (interaction.isChatInputCommand()) {
            const command = client.commands.get(interaction.commandName);
            if (!command) return;
            await command.execute(interaction);
            return;
        }

        // 2. Handle Button Interactions
        if (interaction.isButton()) {
            const data = getGiveaway(interaction.message.id);
            if (!data) {
                return interaction.reply({ content: '❌ This giveaway is no longer active.', ephemeral: true });
            }

            if (interaction.customId === 'enter_giveaway') {
                if (data.participants.has(interaction.user.id)) {
                    return interaction.reply({ content: '❌ You have already entered this giveaway!', ephemeral: true });
                }

                const member = interaction.member;
                if (!member.roles.cache.has(data.roleId)) {
                    return interaction.reply({ content: '❌ You do not have the required role to join this giveaway.', ephemeral: true });
                }

                data.participants.add(interaction.user.id);
                return interaction.reply({ content: '✅ You have successfully entered the giveaway! Good luck!', ephemeral: true });
            }

            if (interaction.customId === 'view_participants') {
                const participantsArray = Array.from(data.participants);
                if (participantsArray.length === 0) {
                    return interaction.reply({ content: 'ℹ️ No participants have joined yet.', ephemeral: true });
                }

                const mentions = participantsArray.map(id => `<@${id}>`).join(', ');
                const resultMsg = `👥 **Current Participants (${participantsArray.length}):**\n${mentions.substring(0, 1900)}${mentions.length > 1900 ? '...' : ''}`;
                
                return interaction.reply({ content: resultMsg, ephemeral: true });
            }
        }
    } catch (error) {
        console.error('Interaction processing error:', error);
        
        // Safe error reporting
        const errorContent = { content: '❌ There was an error while processing this interaction!', ephemeral: true };
        try {
            if (interaction.replied || interaction.deferred) {
                await interaction.editReply(errorContent).catch(() => {});
            } else {
                await interaction.reply(errorContent).catch(() => {});
            }
        } catch (innerError) {
            console.error('Failed to report interaction error:', innerError);
        }
    }
});

client.login(process.env.DISCORD_TOKEN);
