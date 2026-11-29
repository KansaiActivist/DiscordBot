const prefectures = require("../../data/prefectures.json");

/**
 * 名前または別名から地域を検索
 * @param {string} query
 * @returns {Object|null}
 */
function findCity(query) {

    if (!query) return null;

    const keyword = String(query).trim().toLowerCase();

    return (
        prefectures.find(city =>
            city.aliases.some(alias =>
                alias.toLowerCase() === keyword
            )
        ) || null
    );

}

/**
 * オートコンプリート候補取得
 * @param {string} query
 * @returns {Array}
 */
function searchCities(query = "") {

    const keyword = String(query ?? "").trim().toLowerCase();

    return prefectures.filter(city =>
        city.aliases.some(alias =>
            alias.toLowerCase().includes(keyword)
        )
    );

}

module.exports = {
    findCity,
    searchCities,
    prefectures
};