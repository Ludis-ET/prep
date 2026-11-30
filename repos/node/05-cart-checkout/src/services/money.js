// 1725 -> "17.25"
function money(cents) {
  return (cents / 100).toFixed(2);
}

module.exports = { money };
