/**
 * APIキャッシュ
 */

const cache = new Map();

/**
 * キャッシュ取得
 * @param {string} key
 * @returns {Object|null}
 */
function getCache(key) {

    const data = cache.get(key);

    if (!data) return null;

    if (Date.now() > data.expires) {
        cache.delete(key);
        return null;
    }

    return data.value;

}

/**
 * キャッシュ保存
 * @param {string} key
 * @param {Object} value
 * @param {number} ttl
 */
function setCache(key, value, ttl = 300000) {

    cache.set(key, {
        value,
        expires: Date.now() + ttl
    });

}

/**
 * キャッシュ削除
 */
function clearCache() {
    cache.clear();
}

module.exports = {
    getCache,
    setCache,
    clearCache
};