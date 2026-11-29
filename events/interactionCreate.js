const { Events } = require("discord.js");

module.exports = {
    name: Events.InteractionCreate,

    async execute(interaction) {
        if (interaction.isAutocomplete()) {

    const command =
        interaction.client.commands.get(interaction.commandName);

    if (command?.autocomplete) {
        return command.autocomplete(interaction);
    }

}

        if (!interaction.isChatInputCommand()) return;

        const command = interaction.client.commands.get(interaction.commandName);

        if (!command) return;

        try {

            await command.execute(interaction);

        } catch (error) {

            console.error(error);

            if (interaction.replied || interaction.deferred) {

                await interaction.followUp({
                    content: "コマンドの実行中にエラーが発生しました。",
                    ephemeral: true
                });

            } else {

                await interaction.reply({
                    content: "コマンドの実行中にエラーが発生しました。",
                    ephemeral: true
                });

            }

        }

    }
};