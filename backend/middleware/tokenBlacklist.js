// tokenBlacklist.js – simple in‑memory blacklist for JWTs
// NOTE: In production you would use a persistent store (Redis) with TTL.

const blacklist = new Set();

/**
 * Add a token to the blacklist.
 * @param {string} token JWT to blacklist
 */
function add(token) {
  blacklist.add(token);
}

/**
 * Check if a token is blacklisted.
 * @param {string} token JWT to check
 * @returns {boolean}
 */
function has(token) {
  return blacklist.has(token);
}

module.exports = { add, has };
