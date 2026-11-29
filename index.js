require("dotenv").config();

const fs = require("node:fs");
const path = require("node:path");

const {
    Client,
    Collection,
    GatewayIntentBits,
    ActivityType,
    Events,
    PresenceUpdateStatus
} = require("discord.js");

const ACTIVITY_NAME = "精スプ";

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds
    ]
});

client.commands = new Collection();

//
// コマンド読み込み
//

const commandsPath = path.join(__dirname, "commands");

const commandFiles = fs
    .readdirSync(commandsPath)
    .filter(file => file.endsWith(".js"));

for (const file of commandFiles) {

    const filePath = path.join(commandsPath, file);
    const command = require(filePath);

    if ("data" in command && "execute" in command) {

        client.commands.set(command.data.name, command);

        console.log(`読み込み: ${command.data.name}`);

    } else {

        console.warn(
            `${file} はコマンド形式ではありません。`
        );

    }
}

//
// イベント読み込み
//

const eventsPath = path.join(__dirname, "events");

const eventFiles = fs
    .readdirSync(eventsPath)
    .filter(file => file.endsWith(".js"));

for (const file of eventFiles) {

    const filePath = path.join(eventsPath, file);
    const event = require(filePath);

    if (event.once) {

        client.once(
            event.name,
            (...args) => event.execute(...args)
        );

    } else {

        client.on(
            event.name,
            (...args) => event.execute(...args)
        );

    }
}

//
// Bot起動時
//

client.once(Events.ClientReady, readyClient => {
    console.log("================================");
    console.log("Botログイン成功");
    console.log(`Bot: ${readyClient.user.tag}`);
    console.log(`Bot ID: ${readyClient.user.id}`);
    console.log(`サーバー数: ${readyClient.guilds.cache.size}`);

    readyClient.guilds.cache.forEach(guild => {
        console.log(
            `参加サーバー: ${guild.name} (${guild.id})`
        );
    });

    console.log("================================");

    readyClient.user.setPresence({
        status: PresenceUpdateStatus.Online,
        afk: false,
        activities: [
            {
                name: ACTIVITY_NAME,
                type: ActivityType.Playing
            }
        ]
    });
});
//
// ログイン
//

client.login(process.env.TOKEN);