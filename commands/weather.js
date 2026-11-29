const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");

const { findCity } = require("../utils/weather/cities");
const weatherCodes = require("../utils/weather/weatherCodes");
const { weatherAutocomplete } = require("../utils/weather/autocomplete");

module.exports = {
    data: new SlashCommandBuilder()
        .setName("weather")
        .setDescription("指定した都道府県の現在の天気を表示します")
        .addStringOption(option =>
            option
                .setName("都市")
                .setDescription("例: 東京")
                .setRequired(true)
                .setAutocomplete(true)
        ),

    async autocomplete(interaction) {
        return weatherAutocomplete(interaction);
    },

    async execute(interaction) {

        const city = interaction.options.getString("都市");
        console.log("入力:", city);
console.log("検索結果:", findCity(city));

        const location = findCity(city);

        if (!location) {
            return interaction.reply({
                content: "対応していない都道府県です。",
                ephemeral: true
            });
        }

        try {

            const res = await fetch(
                `https://api.open-meteo.com/v1/forecast?latitude=${location.latitude}&longitude=${location.longitude}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code`
            );

            if (!res.ok) {
                throw new Error("API取得失敗");
            }

            const data = await res.json();

            const weather =
                weatherCodes[data.current.weather_code] ?? {
                    text: "❓ 不明",
                    color: 0x808080
                };

            const embed = new EmbedBuilder()
                .setTitle(`${weather.text} ${location.name}`)
                .setColor(weather.color)
                .addFields(
                    {
                        name: "🌡 気温",
                        value: `${data.current.temperature_2m}℃`,
                        inline: true
                    },
                    {
                        name: "💧 湿度",
                        value: `${data.current.relative_humidity_2m}%`,
                        inline: true
                    },
                    {
                        name: "💨 風速",
                        value: `${data.current.wind_speed_10m} km/h`,
                        inline: true
                    }
                )
                .setTimestamp();

            await interaction.reply({
                embeds: [embed]
            });

        } catch (error) {

            console.error(error);

            await interaction.reply({
                content: "天気情報の取得に失敗しました。",
                ephemeral: true
            });

        }

    }
};