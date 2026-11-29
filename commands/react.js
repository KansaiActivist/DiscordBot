const {
    SlashCommandBuilder,
    MessageFlags
} = require("discord.js");

module.exports = {
    data: new SlashCommandBuilder()
        .setName("react")
        .setDescription("指定した投稿に複数のリアクションをランダムな順番で付けます")
        .addStringOption(option =>
            option
                .setName("投稿")
                .setDescription("リアクションを付けるDiscord投稿のURL")
                .setRequired(true)
        )
        .addStringOption(option =>
            option
                .setName("リアクション")
                .setDescription("リアクションをカンマ区切りで指定（例：👍,😂,💀,🔥）")
                .setRequired(true)
        ),

    async execute(interaction) {
        const messageUrl = interaction.options.getString("投稿");
        const reactionText = interaction.options.getString("リアクション");

        // DiscordメッセージURLを解析
        const match = messageUrl.match(
            /^https?:\/\/(?:www\.)?discord\.com\/channels\/(\d+)\/(\d+)\/(\d+)$/
        );

        if (!match) {
            return interaction.reply({
                content: "❌ 正しいDiscord投稿URLを指定してください。",
                flags: MessageFlags.Ephemeral
            });
        }

        const [, guildId, channelId, messageId] = match;

        // コマンドを実行したサーバーと投稿URLのサーバーを確認
        if (interaction.guildId !== guildId) {
            return interaction.reply({
                content: "❌ このサーバーの投稿のみ指定できます。",
                flags: MessageFlags.Ephemeral
            });
        }

        // リアクションを分割
        let reactions = reactionText
            .split(",")
            .map(reaction => reaction.trim())
            .filter(Boolean);

        // 重複削除
        reactions = [...new Set(reactions)];

        if (reactions.length === 0) {
            return interaction.reply({
                content: "❌ リアクションを1つ以上指定してください。",
                flags: MessageFlags.Ephemeral
            });
        }

        await interaction.deferReply({
            flags: MessageFlags.Ephemeral
        });

        try {
            // チャンネル取得
            const channel = await interaction.client.channels.fetch(channelId);

            if (!channel || !channel.isTextBased()) {
                throw new Error("指定されたチャンネルを取得できません。");
            }

            // 投稿取得
            const message = await channel.messages.fetch(messageId);

            // ランダムな順番にシャッフル
            for (let i = reactions.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));

                [reactions[i], reactions[j]] = [
                    reactions[j],
                    reactions[i]
                ];
            }

            let success = 0;
            const failed = [];

            // リアクションを順番に追加
            for (const reaction of reactions) {
                try {
                    await message.react(reaction);
                    success++;

                    // APIへの連続アクセスを少し間隔を空ける
                    await new Promise(resolve =>
                        setTimeout(resolve, 300)
                    );
                } catch (error) {
                    console.error(
                        `リアクション追加失敗: ${reaction}`,
                        error
                    );

                    failed.push(reaction);
                }
            }

            let result = `✅ リアクション完了\n`;
            result += `成功: ${success}/${reactions.length}`;

            if (failed.length > 0) {
                result += `\n失敗: ${failed.join(" ")}`;
            }

            await interaction.editReply({
                content: result
            });

        } catch (error) {
            console.error("リアクションコマンドエラー:", error);

            await interaction.editReply({
                content:
                    "❌ 投稿の取得またはリアクション追加に失敗しました。"
            });
        }
    }
};