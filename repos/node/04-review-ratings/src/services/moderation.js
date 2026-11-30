// Inappropriate-language filter: whole words, any letter case.
const BANNED = ["scam", "fake", "spam", "garbage"];
const BANNED_PATTERN = new RegExp(`\\b(${BANNED.join("|")})\\b`, "gi");

function isClean(text) {
  return !BANNED_PATTERN.test(text);
}

module.exports = { BANNED, isClean };
