const { EmbedBuilder } = require("discord.js");

const weatherCodes = require("./weatherCodes");
const {
    formatWindDirection,
    formatDateTime,
    formatNumber
} = require("./formatter");

/**
 * 現在の天気Embedを作成
 * @param {string} city
 * @param {Object} data
 * @returns {EmbedBuilder}
 */
function createCurrentWeatherEmbed(city, data) {

    const current = data.current;
    const daily = data.daily;

    const weather =
        weatherCodes[current.weather_code] ?? {
            text: "❓ 不明",
            color: 0x808080
        };

    return new EmbedBuilder()
        .setColor(weather.color)
        .setTitle(`${weather.text} ${city}`)
        .setDescription("現在の天気情報")
        .addFields(
            {
                name: "🌡 気温",
                value: `${formatNumber(current.temperature_2m)}℃`,
                inline: true
            },
            {
                name: "🤚 体感",
                value: `${formatNumber(current.apparent_temperature)}℃`,
                inline: true
            },
            {
                name: "💧 湿度",
                value: `${current.relative_humidity_2m}%`,
                inline: true
            },
            {
                name: "☔ 降水量",
                value: `${formatNumber(current.precipitation)} mm`,
                inline: true
            },
            {
                name: "💨 風速",
                value: `${formatNumber(current.wind_speed_10m)} km/h`,
                inline: true
            },
            {
                name: "🧭 風向",
                value: formatWindDirection(current.wind_direction_10m),
                inline: true
            },
            {
                name: "🌅 日の出",
                value: daily.sunrise[0].slice(11, 16),
                inline: true
            },
            {
                name: "🌇 日の入り",
                value: daily.sunset[0].slice(11, 16),
                inline: true
            },
            {
                name: "☂️ 降水確率",
                value: `${daily.precipitation_probability_max[0]}%`,
                inline: true
            }
        )
        .setFooter({
            text: `更新: ${formatDateTime(current.time)}`
        })
        .setTimestamp();
}

module.exports = {
    createCurrentWeatherEmbed
};