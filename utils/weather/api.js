const { findCity } = require("./cities");
const { getCache, setCache } = require("./cache");

/**
 * 指定した地域の天気情報を取得
 * @param {string} city
 * @returns {Promise<Object>}
 */
async function getWeather(city) {

    const location = findCity(city);
    const cacheKey = location.name;

const cached = getCache(cacheKey);

if (cached) {
    return cached;
}

    if (!location) {
        throw new Error("UNKNOWN_CITY");
    }

    const url =
        `https://api.open-meteo.com/v1/forecast` +
        `?latitude=${location.lat}` +
        `&longitude=${location.lon}` +
        `&current=` +
        [
            "temperature_2m",
            "relative_humidity_2m",
            "apparent_temperature",
            "precipitation",
            "weather_code",
            "wind_speed_10m",
            "wind_direction_10m"
        ].join(",") +
        `&daily=` +
        [
            "weather_code",
            "temperature_2m_max",
            "temperature_2m_min",
            "sunrise",
            "sunset",
            "precipitation_probability_max"
        ].join(",") +
        `&timezone=Asia%2FTokyo`;

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error(`HTTP_${response.status}`);
    }

    const data = await response.json();

setCache(cacheKey, data);

return data;

}

module.exports = {
    getWeather
};