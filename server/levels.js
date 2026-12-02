const LEVEL_PATTERN = /^(G(?:0[1-9]|1[01])|OL|AL)$/;

function isLevel(value) {
  return typeof value === 'string' && LEVEL_PATTERN.test(value);
}

module.exports = { isLevel };
