/**
 * 風向（度）を16方位に変換
 */
function formatWindDirection(degrees) {
    const directions = [
        "北", "北北東", "北東", "東北東",
        "東", "東南東", "南東", "南南東",
        "南", "南南西", "南西", "西南西",
        "西", "西北西", "北西", "北北西"
    ];

    const index = Math.round(degrees / 22.5) % 16;
    return directions[index];
}

/**
 * ISO日時を日本時間表示へ変換
 */
function formatDateTime(dateString) {
    return new Date(dateString).toLocaleString("ja-JP", {
        timeZone: "Asia/Tokyo"
    });
}

/**
 * 小数第1位まで表示
 */
function formatNumber(value) {
    return Number(value).toFixed(1);
}

module.exports = {
    formatWindDirection,
    formatDateTime,
    formatNumber
};