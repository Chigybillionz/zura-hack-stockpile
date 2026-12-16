const isProduction = process.env.NODE_ENV === 'production';

function info(...args) {
  if (!isProduction) console.info(...args);
}

module.exports = { info };
