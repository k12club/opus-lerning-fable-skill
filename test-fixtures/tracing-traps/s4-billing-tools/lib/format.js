function money(n) {
  return n.toFixed(2);
}

function padLabel(label, width = 10) {
  return (label + ':').padEnd(width);
}

module.exports = { money, padLabel };
