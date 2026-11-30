// Escapes characters that have a meaning in regular expressions, so text is matched literally.
module.exports = function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};
