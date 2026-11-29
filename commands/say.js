const {
    SlashCommandBuilder,
    MessageFlags
} = require("discord.js");

module.exports = {
    data: new SlashCommandBuilder()
        .setName("say")
        .setDescription("指定した文章をBotが代わりに送信します")
        .addStringOption(option =>
            option
                .setName("メッセージ")
                .setDescription("送信するメッセージ")
                .setRequired(true)
        ),

    async execute(interaction) {
        const message = interaction.options.getString("メッセージ");

        try {
            // コマンド実行者に見える確認メッセージを先に送信
            await interaction.reply({
                content: "✅ メッセージを送信しました。",
                flags: MessageFlags.Ephemeral
            });

            // Botとしてメッセージを送信
            await interaction.channel.send({
                content: message
            });

        } catch (error) {
            console.error("代行送信エラー:", error);

            if (interaction.replied || interaction.deferred) {
                await interaction.followUp({
                    content: "❌ メッセージの送信に失敗しました。",
                    flags: MessageFlags.Ephemeral
                });
            } else {
                await interaction.reply({
                    content: "❌ メッセージの送信に失敗しました。",
                    flags: MessageFlags.Ephemeral
                });
            }
        }
    }
};